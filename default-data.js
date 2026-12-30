(function (global) {
  'use strict';

  var DEFAULT_WORKSPACE = {
    version: 1,
    workspaceName: '임원진 워크스페이스',
    rootPageId: 'page-home',
    updatedAt: new Date().toISOString(),
    pages: {
      'page-home': {
        id: 'page-home',
        parentId: null,
        title: '임원진 운영 보드',
        iconType: 'svg',
        icon: 'megaphone',
        cover: '',
        updatedAt: new Date().toISOString(),
        blocks: [
          {
            id: 'blk-callout-1',
            type: 'callout',
            icon: 'megaphone',
            color: 'gray',
            text: '미리미리 합시다.'
          },
          {
            id: 'blk-page-issues',
            type: 'page_link',
            pageId: 'page-issues',
            externalUrl: 'https://app.notion.com/p/43852fc2cf8580e38fcaf21d33f0b381?pvs=21'
          },
          {
            id: 'blk-h2-before',
            type: 'h2',
            text: '개강 전'
          },
          {
            id: 'blk-todo-1',
            type: 'todo',
            checked: false,
            text: '동아리 일정 캘린더화 (노션)'
          },
          {
            id: 'blk-todo-2',
            type: 'todo',
            checked: false,
            text: '임원진 구성'
          },
          {
            id: 'blk-todo-3',
            type: 'todo',
            checked: false,
            text: '구글폼 제작 및 통계 시트 완성'
          },
          {
            id: 'blk-h2-semester',
            type: 'h2',
            text: '학기 중'
          },
          {
            id: 'blk-todo-4',
            type: 'todo',
            checked: false,
            text: '팀 구성 (3~4팀, 인원 적은 파트 기준으로 팀 획정)'
          },
          {
            id: 'blk-todo-5',
            type: 'todo',
            checked: false,
            text: '개강총회 일정 설정 및 장소 예약'
          },
          {
            id: 'blk-h2-vacation',
            type: 'h2',
            text: '방학 후'
          },
          {
            id: 'blk-page-manual',
            type: 'page_link',
            pageId: 'page-manual',
            externalUrl: 'https://app.notion.com/p/43852fc2cf858078be9cd7b98e568d5f?pvs=21'
          },
          {
            id: 'blk-page-untitled',
            type: 'page_link',
            pageId: 'page-untitled',
            externalUrl: 'https://app.notion.com/p/43852fc2cf85806d92eaf1ffd118fa46?pvs=21'
          }
        ]
      },
      'page-issues': {
        id: 'page-issues',
        parentId: 'page-home',
        title: '문제점',
        iconType: 'emoji',
        icon: '⚠️',
        cover: '',
        externalUrl: 'https://app.notion.com/p/43852fc2cf8580e38fcaf21d33f0b381?pvs=21',
        updatedAt: new Date().toISOString(),
        blocks: [
          {
            id: 'blk-issues-callout',
            type: 'callout',
            icon: '💡',
            color: 'yellow',
            text: '이전 학기 운영 중 발생했던 문제점과 개선 방안을 정리하는 공간입니다.'
          },
          {
            id: 'blk-issues-1',
            type: 'bullet',
            text: '일정 공유 지연 및 공지 누락 방지 필요'
          },
          {
            id: 'blk-issues-2',
            type: 'bullet',
            text: '파트별 인원 편차 고려한 사전 팀 배정 기준 마련'
          },
          {
            id: 'blk-issues-3',
            type: 'text',
            text: ''
          }
        ]
      },
      'page-manual': {
        id: 'page-manual',
        parentId: 'page-home',
        title: '팀장 매뉴얼',
        iconType: 'emoji',
        icon: '📘',
        cover: '',
        externalUrl: 'https://app.notion.com/p/43852fc2cf858078be9cd7b98e568d5f?pvs=21',
        updatedAt: new Date().toISOString(),
        blocks: [
          {
            id: 'blk-manual-callout',
            type: 'callout',
            icon: '📋',
            color: 'blue',
            text: '팀장이 학기 및 방학 동안 챙겨야 할 핵심 업무 가이드입니다.'
          },
          {
            id: 'blk-manual-toggle-1',
            type: 'toggle',
            open: true,
            text: '팀 운영 기본 체크리스트',
            content: '• 주간 모임 일정 조율 및 출석 확인\n• 진행 상황 임원진 공유\n• 팀원 애로사항 파악 및 피드백 전달'
          },
          {
            id: 'blk-manual-2',
            type: 'text',
            text: ''
          }
        ]
      },
      'page-untitled': {
        id: 'page-untitled',
        parentId: 'page-home',
        title: '제목 없음',
        iconType: 'emoji',
        icon: '📄',
        cover: '',
        externalUrl: 'https://app.notion.com/p/43852fc2cf85806d92eaf1ffd118fa46?pvs=21',
        updatedAt: new Date().toISOString(),
        blocks: [
          {
            id: 'blk-untitled-1',
            type: 'text',
            text: '내용을 입력하거나 "/"를 눌러 새 블록을 추가하세요.'
          }
        ]
      }
    }
  };

  global.MGM_DEFAULT_DATA = DEFAULT_WORKSPACE;
})(window);
