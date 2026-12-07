import { FlutterProjectTypes } from '@/define/GenerationTypes';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import type { ProjectNameIssue } from '@/managers/project_name_rule_manager/ProjectNameRuleManagerTypes';

// 이름이 npm 패키지 이름으로 쓰이는 타입.
const NpmNamedProjectTypes = ['nodejs-front', 'wxt-browser-extension'];
const NpmNamePattern = /^[a-z0-9._-]+$/;
// Dart 패키지 이름: 소문자, 숫자, 밑줄만 쓰고 숫자로 시작하지 않는다. flutter create가 받는 이름이고,
// lib 아래의 import(package:<이름>/...)에도 그대로 들어가므로 프레임워크 초기화를 꺼도 지켜야 한다.
// 예약어처럼 여기서 보지 않는 규칙은 flutter create가 알려 준다.
const DartPackageNamePattern = /^[a-z_][a-z0-9_]*$/;

// 타입에 따라 프로젝트 이름이 지켜야 하는 규칙. 생성 엔진과 화면이 같은 것을 쓴다.
// 화면에서 통과한 이름을 엔진이 막거나, 프레임워크 도구의 영어 오류로 뒤늦게 실패하는 일을 줄이려는 것이다.
// 화면(renderer)에서도 가져오므로 Node API를 쓰지 않는다.
export class ProjectNameRuleManager extends Manager
{
    public readonly Type = ManagerType.Rule;

    public FindProjectNameIssue(ProjectType: string, Name: string): ProjectNameIssue | null
    {
        if (NpmNamedProjectTypes.includes(ProjectType))
        {
            if (Name.toLowerCase() !== Name)
            {
                return 'NpmUppercase';
            }

            return NpmNamePattern.test(Name) ? null : 'NpmCharset';
        }

        if (FlutterProjectTypes.includes(ProjectType))
        {
            return DartPackageNamePattern.test(Name) ? null : 'DartPackageName';
        }

        return null;
    }
}
