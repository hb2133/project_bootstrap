import 'dart:async';

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

// 떠 있는 화면을 읽고 조작한다. 이름표가 붙은 위젯을 다룬다.
// 이름표와 메타는 Flutter의 Semantics 위젯에 identifier로 단다:
//     Semantics(identifier: 'ue-name:Add', child: ...)             조작하거나 읽을 요소
//     Semantics(identifier: 'ue-component:FormSection', child: ...)  Section의 root
//     Semantics(identifier: 'ue-page:RecordsPanel', child: ...)      Panel의 root
// 조작은 사람이 한 것과 같은 길을 지난다. 누르는 것은 그 자리에 누름과 뗌을 넣는 것이고, 꺼져 있거나 가려진 요소는 조작하지 않는다.

const String ScreenNamePrefix = 'ue-name:';
const String ScreenComponentPrefix = 'ue-component:';
const String ScreenPagePrefix = 'ue-page:';

enum ScreenOperationStatus
{
  Ok,
  NoScreen,
  NotFound,
  Ambiguous,
  Disabled,
  Covered,
  NotFillable,
  NoSuchOption,
  BadValue,
}

// 이름표가 붙은 요소 하나.
class ScreenElement
{
  final String? Page;
  final String? Component;
  final String Name;
  // input, checkbox, radio, select, button, text
  final String Kind;
  final String? Value;
  final String Text;
  final bool IsDisabled;
  // 지금 그 자리를 눌렀을 때 이 요소가 받는지 (보이고, 다른 것에 가려지지 않았는지).
  final bool IsReachable;

  const ScreenElement({
    required this.Page,
    required this.Component,
    required this.Name,
    required this.Kind,
    required this.Value,
    required this.Text,
    required this.IsDisabled,
    required this.IsReachable,
  });

  Map<String, Object?> ToJson()
  {
    return <String, Object?>{
      'Page': Page,
      'Component': Component,
      'Name': Name,
      'Kind': Kind,
      'Value': Value,
      'Text': Text,
      'IsDisabled': IsDisabled,
      'IsReachable': IsReachable,
    };
  }
}

class ScreenOperationResult
{
  final ScreenOperationStatus Status;
  final List<ScreenElement> Elements;
  final int MatchCount;

  const ScreenOperationResult(this.Status, {this.Elements = const <ScreenElement>[], this.MatchCount = 0});
}

class _Tagged
{
  final Element Item;
  final String Name;
  final String? Page;
  final String? Component;

  const _Tagged(this.Item, this.Name, this.Page, this.Component);
}

int _NextPointer = 9000;

// 지금 그리는 것들. 트리에는 남아 있지만 그리지 않는 것(다른 화면 밑에 깔린 화면, 고르지 않은 탭)은 들어가지 않는다.
Set<RenderObject> _FindShown()
{
  final Shown = <RenderObject>{};

  void Visit(RenderObject Item)
  {
    Shown.add(Item);

    // 접근성에서만 뺀 것(ExcludeSemantics)은 화면에는 있다.
    if (Item is RenderExcludeSemantics || Item is RenderSemanticsAnnotations)
    {
      Item.visitChildren(Visit);
    }
    else
    {
      Item.visitChildrenForSemantics(Visit);
    }
  }

  WidgetsBinding.instance.renderViews.forEach(Visit);

  return Shown;
}

List<_Tagged> _FindTagged(Element Root)
{
  final Found = <_Tagged>[];
  final Shown = _FindShown();

  void Visit(Element Item, String? Page, String? Component)
  {
    final Current = Item.widget;
    final Identifier = Current is Semantics ? Current.properties.identifier : null;
    var OwnPage = Page;
    var OwnComponent = Component;

    if (Identifier != null && Identifier.startsWith(ScreenPagePrefix))
    {
      OwnPage = Identifier.substring(ScreenPagePrefix.length);
      OwnComponent = null;
    }
    else if (Identifier != null && Identifier.startsWith(ScreenComponentPrefix))
    {
      OwnComponent = Identifier.substring(ScreenComponentPrefix.length);
    }
    else if (Identifier != null && Identifier.startsWith(ScreenNamePrefix) && Shown.contains(Item.renderObject))
    {
      Found.add(_Tagged(Item, Identifier.substring(ScreenNamePrefix.length), Page, Component));
    }

    Item.visitChildren((Element Child) => Visit(Child, OwnPage, OwnComponent));
  }

  Visit(Root, null, null);

  return Found;
}

Element? _FirstDescendant(Element Root, bool Function(Element Item) Matches)
{
  Element? Found;

  void Visit(Element Item)
  {
    if (Found != null)
    {
      return;
    }

    if (Matches(Item))
    {
      Found = Item;
      return;
    }

    Item.visitChildren(Visit);
  }

  Root.visitChildren(Visit);

  return Found;
}

String _TextOf(Element Root)
{
  final Parts = <String>[];

  void Visit(Element Item)
  {
    final Current = Item.widget;

    if (Current is RichText)
    {
      Parts.add(Current.text.toPlainText());
    }

    Item.visitChildren(Visit);
  }

  Root.visitChildren(Visit);

  final Joined = Parts.join(' ').trim();

  return Joined.length > 2000 ? Joined.substring(0, 2000) : Joined;
}

int? _ViewId()
{
  final Views = WidgetsBinding.instance.platformDispatcher.views;

  return Views.isEmpty ? null : Views.first.viewId;
}

Offset? _CenterOf(Element Item)
{
  final Box = Item.renderObject;

  if (Box is RenderBox && Box.attached && Box.hasSize && Box.size.isEmpty == false)
  {
    return Box.localToGlobal(Box.size.center(Offset.zero));
  }

  return null;
}

bool _IsReachable(Element Item)
{
  final Center = _CenterOf(Item);
  final Own = Item.renderObject;
  final View = _ViewId();

  if (Center == null || Own == null || View == null)
  {
    return false;
  }

  final Result = HitTestResult();

  WidgetsBinding.instance.hitTestInView(Result, Center, View);

  for (final Entry in Result.path)
  {
    Object? Target = Entry.target;

    while (Target is RenderObject)
    {
      if (identical(Target, Own))
      {
        return true;
      }

      Target = Target.parent;
    }
  }

  return false;
}

// 선택지의 값을 글자로 바꾼다. enum은 이름만 쓴다.
String _OptionText(Object? Value)
{
  return Value is Enum ? Value.name : '$Value';
}

bool _IsToggle(Element Item)
{
  return Item is StatefulElement && Item.state is ToggleableStateMixin;
}

bool _IsPressable(Element Item)
{
  final Current = Item.widget;

  return Current is ButtonStyleButton
      || (Current is InkResponse && (Current.onTap != null || Current.onTapDown != null))
      || (Current is GestureDetector && (Current.onTap != null || Current.onTapDown != null || Current.onTapUp != null));
}

ScreenElement _Describe(_Tagged Tagged)
{
  final Item = Tagged.Item;
  final Editable = _FirstDescendant(Item, (Element Each) => Each.widget is EditableText);
  final Toggle = Editable == null ? _FirstDescendant(Item, _IsToggle) : null;
  final Dropdown = Editable == null && Toggle == null ? _FirstDescendant(Item, (Element Each) => Each.widget is DropdownButton) : null;
  final Button = _FirstDescendant(Item, (Element Each) => Each.widget is ButtonStyleButton);
  var Kind = 'text';
  String? Value;
  var IsDisabled = false;

  if (Editable != null)
  {
    final State = (Editable as StatefulElement).state as EditableTextState;

    Kind = 'input';
    Value = State.textEditingValue.text;
    IsDisabled = (Editable.widget as EditableText).readOnly;
  }
  else if (Toggle != null)
  {
    final State = (Toggle as StatefulElement).state as ToggleableStateMixin;

    Kind = _FirstDescendant(Item, (Element Each) => Each.widget is Radio) != null ? 'radio' : 'checkbox';
    Value = '${State.value ?? false}';
    IsDisabled = State.isInteractive == false;
  }
  else if (Dropdown != null)
  {
    // 선택지의 타입마다 onChanged의 타입이 달라서 dynamic으로 읽는다.
    final dynamic Current = Dropdown.widget;

    Kind = 'select';
    Value = Current.value == null ? null : _OptionText(Current.value as Object?);
    IsDisabled = Current.onChanged == null;
  }
  else if (Button != null)
  {
    Kind = 'button';
    IsDisabled = (Button.widget as ButtonStyleButton).enabled == false;
  }
  else if (_FirstDescendant(Item, _IsPressable) != null)
  {
    Kind = 'button';
  }

  return ScreenElement(
    Page: Tagged.Page,
    Component: Tagged.Component,
    Name: Tagged.Name,
    Kind: Kind,
    Value: Value,
    Text: _TextOf(Item),
    IsDisabled: IsDisabled,
    IsReachable: _IsReachable(Item),
  );
}

// 화면이 다시 그려질 때까지 기다린다.
Future<void> _Settle() async
{
  final Binding = WidgetsBinding.instance;

  for (var Round = 0; Round < 2; Round += 1)
  {
    if (Binding.framesEnabled)
    {
      Binding.scheduleFrame();
    }
    else
    {
      // 창이 그리지 않는 상태(최소화 등)다. 엔진이 프레임을 주지 않으므로 직접 한 번 돌린다.
      Binding.scheduleWarmUpFrame();
    }

    await Binding.endOfFrame.timeout(const Duration(milliseconds: 300), onTimeout: () {});
  }
}

Future<void> _Tap(Element Item) async
{
  final Center = _CenterOf(Item);
  final View = _ViewId();

  if (Center == null || View == null)
  {
    return;
  }

  final Pointer = _NextPointer++;

  GestureBinding.instance.handlePointerEvent(PointerDownEvent(pointer: Pointer, position: Center, viewId: View));
  GestureBinding.instance.handlePointerEvent(PointerUpEvent(pointer: Pointer, position: Center, viewId: View));
  await Future<void>.delayed(const Duration(milliseconds: 40));
  await _Settle();
}

Future<ScreenOperationResult> _Operate(String Operation, String Target, String Value) async
{
  final Root = WidgetsBinding.instance.rootElement;

  if (Root == null || _ViewId() == null)
  {
    return const ScreenOperationResult(ScreenOperationStatus.NoScreen);
  }

  // 바로 앞의 명령이 바꾼 것까지 그려진 화면을 본다.
  await _Settle();

  if (Operation == 'Read')
  {
    final All = _FindTagged(Root).map(_Describe).toList();

    return ScreenOperationResult(ScreenOperationStatus.Ok, Elements: All, MatchCount: All.length);
  }

  // 대상은 "<이름>" 또는 "<Section 이름>/<이름>"이다.
  final Separator = Target.lastIndexOf('/');
  final ComponentName = Separator >= 0 ? Target.substring(0, Separator) : null;
  final ElementName = Target.substring(Separator + 1);
  final Matches = _FindTagged(Root)
      .where((_Tagged Each) => Each.Name == ElementName && (ComponentName == null || Each.Component == ComponentName))
      .toList();

  if (Matches.length != 1)
  {
    return ScreenOperationResult(Matches.isEmpty ? ScreenOperationStatus.NotFound : ScreenOperationStatus.Ambiguous, MatchCount: Matches.length);
  }

  final Tagged = Matches.single;

  // 화면 밖으로 밀려나 있으면 보이는 자리로 옮긴다.
  await Scrollable.ensureVisible(Tagged.Item, alignment: 0.5);
  await _Settle();

  final Before = _Describe(Tagged);

  ScreenOperationResult Finish(ScreenOperationStatus Status)
  {
    return ScreenOperationResult(Status, Elements: <ScreenElement>[Tagged.Item.mounted ? _Describe(Tagged) : Before], MatchCount: 1);
  }

  if (Before.IsDisabled)
  {
    return Finish(ScreenOperationStatus.Disabled);
  }

  if (Before.IsReachable == false)
  {
    return Finish(ScreenOperationStatus.Covered);
  }

  if (Operation == 'Click')
  {
    await _Tap(Tagged.Item);

    return Finish(ScreenOperationStatus.Ok);
  }

  if (Before.Kind == 'input')
  {
    final Editable = _FirstDescendant(Tagged.Item, (Element Each) => Each.widget is EditableText)!;
    final State = (Editable as StatefulElement).state as EditableTextState;

    // 사람이 친 것과 같은 길로 넣는다. 그래야 위젯이 onChanged를 부른다.
    State.userUpdateTextEditingValue(
      TextEditingValue(text: Value, selection: TextSelection.collapsed(offset: Value.length)),
      SelectionChangedCause.keyboard,
    );
    await _Settle();

    return Finish(ScreenOperationStatus.Ok);
  }

  if (Before.Kind == 'checkbox' || Before.Kind == 'radio')
  {
    // 라디오는 사람도 끌 수 없다. 끄려면 같은 묶음의 다른 라디오를 켠다.
    if (Value != 'true' && (Before.Kind == 'radio' || Value != 'false'))
    {
      return Finish(ScreenOperationStatus.BadValue);
    }

    if (Before.Value != Value)
    {
      await _Tap(Tagged.Item);
    }

    return Finish(ScreenOperationStatus.Ok);
  }

  if (Before.Kind == 'select')
  {
    final dynamic Current = _FirstDescendant(Tagged.Item, (Element Each) => Each.widget is DropdownButton)!.widget;
    final Options = (Current.items as List<DropdownMenuItem<dynamic>>?) ?? const <DropdownMenuItem<dynamic>>[];
    final Chosen = Options.where((DropdownMenuItem<dynamic> Each) => Each.enabled && _OptionText(Each.value as Object?) == Value).toList();

    if (Chosen.isEmpty)
    {
      return Finish(ScreenOperationStatus.NoSuchOption);
    }

    // 사람이 선택지를 눌렀을 때 위젯이 부르는 것을 부른다.
    Function.apply(Current.onChanged as Function, <Object?>[Chosen.first.value]);
    await _Settle();

    return Finish(ScreenOperationStatus.Ok);
  }

  return Finish(ScreenOperationStatus.NotFillable);
}

// 지금 화면에서 이름표가 붙은 요소를 모두 읽는다.
Future<ScreenOperationResult> ReadScreen()
{
  return _Operate('Read', '', '');
}

// 입력 요소에 값을 넣는다. 체크박스는 true 또는 false, 라디오는 true.
Future<ScreenOperationResult> FillOnScreen(String Target, String Value)
{
  return _Operate('Fill', Target, Value);
}

// 요소를 누른다.
Future<ScreenOperationResult> ClickOnScreen(String Target)
{
  return _Operate('Click', Target, '');
}
