import 'package:flutter/foundation.dart';

import 'package:{project_name}/managers/manager.dart';

// Manager가 화면에 알리는 이벤트의 길. 같은 프로세스 안에서 바로 전달한다.
// 보내는 것은 Manager다. 이 mixin을 붙인 Manager가 Emit(이벤트 이름, 내용)으로 보낸다:
//     class NoteManager extends Manager with ManagerEvents
// 듣는 것은 Panel의 구독 Controller다. SubscribeManagerEvent로 듣고, 돌려받은 함수로 듣기를 멈춘다.
// 이벤트는 그 순간 듣고 있는 쪽에게만 가고 쌓이지 않는다. 이벤트 이름은 lib/define에 둔다.

typedef _EventListener = void Function(Object? Payload);

final Map<String, List<_EventListener>> _ListenersByEvent = <String, List<_EventListener>>{};

mixin ManagerEvents on Manager
{
  @protected
  void Emit(String EventName, Object? Payload)
  {
    // 듣는 쪽이 받는 도중에 듣기를 멈춰도 되게, 그때의 목록을 따로 떠서 돈다.
    for (final Listener in List<_EventListener>.of(_ListenersByEvent[EventName] ?? const <_EventListener>[]))
    {
      Listener(Payload);
    }
  }
}

// 이벤트 하나를 듣는다. 듣기를 멈추는 함수를 돌려준다.
void Function() SubscribeManagerEvent<TPayload>(String EventName, void Function(TPayload Payload) Listener)
{
  void Receive(Object? Payload)
  {
    Listener(Payload as TPayload);
  }

  (_ListenersByEvent[EventName] ??= <_EventListener>[]).add(Receive);

  return ()
  {
    _ListenersByEvent[EventName]?.remove(Receive);
  };
}
