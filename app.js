(function () {
  'use strict';

  /* ==================== CONSTANTS ==================== */
  var STORAGE_KEY = 'mgm_notion_workspace_v1';
  var AUTH_LOCAL_KEY = 'mgm_notion_auth_local_v1';
  var AUTH_SESSION_KEY = 'mgm_notion_auth_session_v1';
  var THEME_KEY = 'mgm_notion_theme_v1';
  var PASSWORD_SHA256 = '02e9691e49ac85cfe90b1f34cf5168bb17a149e69a31330172668f06f38dd973';

  var MEGAPHONE_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="#787774" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 11v2a2 2 0 0 0 2 2h1.5l4.2 4.2a1 1 0 0 0 1.7-.7V15h.6l6.8 2.6A1 1 0 0 0 21 16.7V7.3a1 1 0 0 0-1.2-.9L13 9H5a2 2 0 0 0-2 2z" fill="#787774" fill-opacity="0.14"/>' +
    '<path d="M13 9v6"/><path d="M7.5 15l1.2 4.2a1.1 1.1 0 0 0 1.3.8h.8"/></svg>';

  var BLOCK_TYPES = [
    { type: 'text', label: '텍스트', sub: '일반 문단 작성', icon: 'T', keywords: 'text 텍스트 문단 일반' },
    { type: 'h1', label: '제목 1', sub: '큰 섹션 제목', icon: 'H1', keywords: 'h1 제목 heading 1' },
    { type: 'h2', label: '제목 2', sub: '중간 섹션 제목', icon: 'H2', keywords: 'h2 제목 소제목 heading 2' },
    { type: 'h3', label: '제목 3', sub: '작은 섹션 제목', icon: 'H3', keywords: 'h3 제목 heading 3' },
    { type: 'todo', label: '할 일 목록', sub: '체크박스로 진행 관리', icon: '☑', keywords: 'todo checklist 체크리스트 할일' },
    { type: 'bullet', label: '글머리 기호', sub: '간단한 목록 작성', icon: '•', keywords: 'bullet list 목록 점' },
    { type: 'callout', label: '콜아웃', sub: '공지·강조 박스', icon: '📢', keywords: 'callout aside 콜아웃 공지 강조' },
    { type: 'toggle', label: '토글 목록', sub: '접고 펼치는 상세 내용', icon: '▸', keywords: 'toggle 토글 접기 펼치기' },
    { type: 'page_link', label: '하위 페이지', sub: '새 하위 페이지 생성 및 연결', icon: '📄', keywords: 'page subpage 페이지 하위' },
    { type: 'link', label: '외부 링크', sub: 'URL 링크 카드 추가', icon: '🔗', keywords: 'link url 링크 북마크' },
    { type: 'divider', label: '구분선', sub: '영역을 시각적으로 분리', icon: '—', keywords: 'divider hr 구분선 선' }
  ];

  var CALLOUT_COLORS = [
    { id: 'gray', label: '회색', bg: 'var(--callout-gray)' },
    { id: 'blue', label: '파랑', bg: 'var(--callout-blue)' },
    { id: 'yellow', label: '노랑', bg: 'var(--callout-yellow)' },
    { id: 'green', label: '초록', bg: 'var(--callout-green)' },
    { id: 'red', label: '빨강', bg: 'var(--callout-red)' },
    { id: 'purple', label: '보라', bg: 'var(--callout-purple)' }
  ];

  var ICON_CHOICES = [
    { type: 'svg', value: 'megaphone', label: '확성기' },
    { type: 'emoji', value: '📌', label: '핀' },
    { type: 'emoji', value: '📢', label: '공지' },
    { type: 'emoji', value: '⚠️', label: '주의' },
    { type: 'emoji', value: '📘', label: '매뉴얼' },
    { type: 'emoji', value: '📄', label: '문서' },
    { type: 'emoji', value: '📅', label: '일정' },
    { type: 'emoji', value: '✅', label: '완료' },
    { type: 'emoji', value: '💡', label: '아이디어' },
    { type: 'emoji', value: '📋', label: '체크' },
    { type: 'emoji', value: '👥', label: '팀' },
    { type: 'emoji', value: '🎯', label: '목표' },
    { type: 'emoji', value: '🔥', label: '중요' },
    { type: 'emoji', value: '📝', label: '메모' },
    { type: 'emoji', value: '🏫', label: '캠퍼스' },
    { type: 'emoji', value: '🎉', label: '행사' },
    { type: 'emoji', value: '📊', label: '통계' },
    { type: 'emoji', value: '⚙️', label: '설정' }
  ];

  var COVER_PRESETS = [
    'linear-gradient(120deg, #e0e7ff 0%, #f3e8ff 50%, #fef3c7 100%)',
    'linear-gradient(120deg, #dbeafe 0%, #e0f2fe 50%, #ecfeff 100%)',
    'linear-gradient(120deg, #fce7f3 0%, #fae8ff 50%, #ede9fe 100%)',
    'linear-gradient(120deg, #dcfce7 0%, #ecfccb 50%, #fef9c3 100%)',
    'linear-gradient(120deg, #f3f4f6 0%, #e5e7eb 50%, #d1d5db 100%)'
  ];

  /* ==================== PURE JS SHA-256 (works on file:// & https://) ==================== */
  function sha256(str) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 128) {
        bytes.push(c);
      } else if (c < 2048) {
        bytes.push((c >> 6) | 192, (c & 63) | 128);
      } else if ((c & 0xfc00) === 0xd800 && i + 1 < str.length && (str.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
        c = 0x10000 + (((c & 0x03ff) << 10) | (str.charCodeAt(++i) & 0x03ff));
        bytes.push((c >> 18) | 240, ((c >> 12) & 63) | 128, ((c >> 6) & 63) | 128, (c & 63) | 128);
      } else {
        bytes.push((c >> 12) | 224, ((c >> 6) & 63) | 128, (c & 63) | 128);
      }
    }

    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];

    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    for (var s = 7; s >= 0; s--) {
      bytes.push(s >= 4 ? Math.floor(bitLen / Math.pow(2, s * 8)) & 0xff : (bitLen >>> (s * 8)) & 0xff);
    }

    var W = new Array(64);
    for (var chunk = 0; chunk < bytes.length; chunk += 64) {
      for (var t = 0; t < 16; t++) {
        var o = chunk + t * 4;
        W[t] = ((bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
      }
      for (var t2 = 16; t2 < 64; t2++) {
        var s0 = rightRotate(W[t2 - 15], 7) ^ rightRotate(W[t2 - 15], 18) ^ (W[t2 - 15] >>> 3);
        var s1 = rightRotate(W[t2 - 2], 17) ^ rightRotate(W[t2 - 2], 19) ^ (W[t2 - 2] >>> 10);
        W[t2] = (W[t2 - 16] + s0 + W[t2 - 7] + s1) >>> 0;
      }
      var a = H[0], b = H[1], c2 = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (var j = 0; j < 64; j++) {
        var S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
        var ch = (e & f) ^ ((~e) & g);
        var temp1 = (h + S1 + ch + K[j] + W[j]) >>> 0;
        var S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
        var maj = (a & b) ^ (a & c2) ^ (b & c2);
        var temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c2; c2 = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c2) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }

    return H.map(function (v) {
      return ('00000000' + v.toString(16)).slice(-8);
    }).join('');
  }

  /* ==================== STATE ==================== */
  var state = {
    workspace: null,
    currentPageId: 'page-home',
    undoStack: [],
    slashContext: null,   // { mode: 'replace'|'insertAfter', blockId, filter, selectedIndex }
    blockMenuBlockId: null,
    iconTarget: null,     // { kind: 'page', pageId } | { kind: 'callout', blockId }
    linkModalContext: null, // { mode: 'create'|'edit', insertAfterId, blockId }
    dragBlockId: null,
    toastTimer: null,
    syncStatus: 'local',
    syncError: '',
    onlineCount: 0,
    lastLocalEditByBlock: {},
    lastLocalTitleEditAt: 0
  };

  /* ==================== DOM REFS ==================== */
  var el = {
    authGate: document.getElementById('authGate'),
    authCard: document.querySelector('.auth-card'),
    authForm: document.getElementById('authForm'),
    authPassword: document.getElementById('authPassword'),
    authRemember: document.getElementById('authRemember'),
    authError: document.getElementById('authError'),
    togglePasswordBtn: document.getElementById('togglePasswordBtn'),

    appShell: document.getElementById('appShell'),
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),
    sidebarOpenBtn: document.getElementById('sidebarOpenBtn'),
    sidebarCloseBtn: document.getElementById('sidebarCloseBtn'),
    workspaceHomeBtn: document.getElementById('workspaceHomeBtn'),
    workspaceNameLabel: document.getElementById('workspaceNameLabel'),
    sidebarSearchInput: document.getElementById('sidebarSearchInput'),
    searchResultsBox: document.getElementById('searchResultsBox'),
    addPageSidebarBtn: document.getElementById('addPageSidebarBtn'),
    pageTree: document.getElementById('pageTree'),
    exportJsonBtn: document.getElementById('exportJsonBtn'),
    importJsonBtn: document.getElementById('importJsonBtn'),
    importJsonInput: document.getElementById('importJsonInput'),
    resetDataBtn: document.getElementById('resetDataBtn'),

    breadcrumbs: document.getElementById('breadcrumbs'),
    presencePill: document.getElementById('presencePill'),
    todoProgressPill: document.getElementById('todoProgressPill'),
    syncStatusBtn: document.getElementById('syncStatusBtn'),
    saveDot: document.getElementById('saveDot'),
    saveStatusText: document.getElementById('saveStatusText'),
    undoBtn: document.getElementById('undoBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIconSun: document.getElementById('themeIconSun'),
    themeIconMoon: document.getElementById('themeIconMoon'),
    lockBtn: document.getElementById('lockBtn'),

    editorScroll: document.getElementById('editorScroll'),
    pageCover: document.getElementById('pageCover'),
    changeCoverBtn: document.getElementById('changeCoverBtn'),
    removeCoverBtn: document.getElementById('removeCoverBtn'),
    changeIconBtn: document.getElementById('changeIconBtn'),
    toggleCoverBtn: document.getElementById('toggleCoverBtn'),
    pageExternalLink: document.getElementById('pageExternalLink'),
    pageIconBtn: document.getElementById('pageIconBtn'),
    pageTitleInput: document.getElementById('pageTitleInput'),
    pageUpdatedAt: document.getElementById('pageUpdatedAt'),
    blockList: document.getElementById('blockList'),
    canvasBottomSpacer: document.getElementById('canvasBottomSpacer'),

    slashMenu: document.getElementById('slashMenu'),
    slashMenuList: document.getElementById('slashMenuList'),
    blockMenu: document.getElementById('blockMenu'),
    blockMenuContent: document.getElementById('blockMenuContent'),
    iconPicker: document.getElementById('iconPicker'),
    iconPickerGrid: document.getElementById('iconPickerGrid'),

    linkModal: document.getElementById('linkModal'),
    linkModalTitle: document.getElementById('linkModalTitle'),
    linkModalClose: document.getElementById('linkModalClose'),
    linkModalCancel: document.getElementById('linkModalCancel'),
    linkModalForm: document.getElementById('linkModalForm'),
    linkTitleInput: document.getElementById('linkTitleInput'),
    linkUrlInput: document.getElementById('linkUrlInput'),

    syncModal: document.getElementById('syncModal'),
    syncModalClose: document.getElementById('syncModalClose'),
    syncModalOk: document.getElementById('syncModalOk'),
    syncModalBody: document.getElementById('syncModalBody'),

    toast: document.getElementById('toast')
  };

  /* ==================== HELPERS ==================== */
  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function genId(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function autoResize(textarea) {
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
  }

  function formatDateTime(isoStr) {
    if (!isoStr) return '';
    try {
      var d = new Date(isoStr);
      return d.toLocaleString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  }

  function renderIconHtml(iconType, iconValue) {
    if (iconType === 'svg' || iconValue === 'megaphone') {
      return MEGAPHONE_SVG;
    }
    return escapeHtml(iconValue || '📄');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.toast.classList.add('hidden');
    }, 2400);
  }

  function closeAllPopovers() {
    el.slashMenu.classList.add('hidden');
    el.blockMenu.classList.add('hidden');
    el.iconPicker.classList.add('hidden');
    state.slashContext = null;
    state.blockMenuBlockId = null;
    state.iconTarget = null;
  }

  function positionMenu(menuEl, anchorRect) {
    menuEl.classList.remove('hidden');
    var pad = 12;
    var menuRect = menuEl.getBoundingClientRect();
    var left = anchorRect.left;
    var top = anchorRect.bottom + 6;

    if (left + menuRect.width > window.innerWidth - pad) {
      left = Math.max(pad, window.innerWidth - menuRect.width - pad);
    }
    if (top + menuRect.height > window.innerHeight - pad) {
      top = Math.max(pad, anchorRect.top - menuRect.height - 6);
    }
    menuEl.style.left = Math.max(pad, left) + 'px';
    menuEl.style.top = Math.max(pad, top) + 'px';
  }

  /* ==================== PERSISTENCE & UNDO ==================== */
  function loadWorkspace() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.pages && parsed.rootPageId && parsed.pages[parsed.rootPageId]) {
          state.workspace = parsed;
          state.currentPageId = parsed.rootPageId;
          return;
        }
      }
    } catch (e) {
      // Fallback to default workspace
    }
    state.workspace = clone(window.MGM_DEFAULT_DATA);
    state.currentPageId = state.workspace.rootPageId;
    persistWorkspace({ localOnly: true });
  }

  function persistWorkspace(options) {
    var opts = (options && typeof options === 'object') ? options : {};
    if (options === false) opts.localOnly = true;

    var page = getCurrentPage();
    var now = new Date().toISOString();
    if (!opts.localOnly) {
      if (page) page.updatedAt = now;
      state.workspace.updatedAt = now;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.workspace));
    } catch (e) {
      showToast('브라우저 저장 공간이 부족합니다. JSON 백업을 권장합니다.');
    }

    if (page) {
      el.pageUpdatedAt.textContent = '마지막 수정: ' + formatDateTime(page.updatedAt);
    }

    if (opts.localOnly) return;

    // Cloud real-time sync (when Firebase is configured)
    var sync = window.MGMRealtimeSync;
    if (sync && sync.isConfigured()) {
      if (opts.mode === 'all') {
        sync.replaceAllPages(state.workspace);
      } else if (Array.isArray(opts.pageIds)) {
        opts.pageIds.forEach(function (pid) {
          var p = state.workspace.pages[pid];
          if (p) {
            p.updatedAt = now;
            sync.savePage(p, true);
          }
        });
      } else if (page) {
        sync.savePage(page, !opts.debounced);
      }
      return;
    }

    // Local-only visual feedback
    el.saveStatusText.textContent = '저장 중...';
    clearTimeout(persistWorkspace._timer);
    persistWorkspace._timer = setTimeout(function () {
      el.saveStatusText.textContent = '로컬 저장됨';
    }, 320);
  }

  /* ==================== REALTIME CLOUD SYNC ==================== */
  function updateSyncStatusUI(status, errMsg) {
    state.syncStatus = status;
    state.syncError = errMsg || '';

    el.saveDot.classList.remove('syncing', 'local', 'error');
    if (status === 'synced') {
      el.saveStatusText.textContent = '실시간 동기화됨';
    } else if (status === 'syncing') {
      el.saveDot.classList.add('syncing');
      el.saveStatusText.textContent = '동기화 중...';
    } else if (status === 'connecting') {
      el.saveDot.classList.add('syncing');
      el.saveStatusText.textContent = '연결 중...';
    } else if (status === 'error') {
      el.saveDot.classList.add('error');
      el.saveStatusText.textContent = '동기화 오류';
    } else {
      el.saveDot.classList.add('local');
      el.saveStatusText.textContent = '로컬 모드';
    }
  }

  function updatePresenceUI(count) {
    state.onlineCount = count || 0;
    if (count > 0 && state.syncStatus !== 'local') {
      el.presencePill.innerHTML = '<span class="presence-dot"></span><span>' + count + '명 접속 중</span>';
      el.presencePill.classList.remove('hidden');
    } else {
      el.presencePill.classList.add('hidden');
    }
  }

  function captureActiveEditorFocus() {
    var active = document.activeElement;
    if (!active) return null;

    if (active === el.pageTitleInput) {
      return {
        kind: 'title',
        start: active.selectionStart,
        end: active.selectionEnd,
        value: active.value
      };
    }

    var row = active.closest && active.closest('.block-row');
    if (row && (active.classList.contains('block-input') || active.classList.contains('toggle-content-input'))) {
      return {
        kind: 'block',
        blockId: row.dataset.blockId,
        field: active.classList.contains('toggle-content-input') ? 'content' : 'text',
        start: active.selectionStart,
        end: active.selectionEnd,
        value: active.value
      };
    }
    return null;
  }

  function restoreActiveEditorFocus(focusInfo) {
    if (!focusInfo) return;
    requestAnimationFrame(function () {
      var target = null;
      if (focusInfo.kind === 'title') {
        target = el.pageTitleInput;
      } else if (focusInfo.kind === 'block') {
        var row = el.blockList.querySelector('.block-row[data-block-id="' + focusInfo.blockId + '"]');
        if (row) {
          target = row.querySelector(focusInfo.field === 'content' ? '.toggle-content-input' : '.block-input');
        }
      }
      if (!target) return;
      target.focus();
      var maxLen = target.value.length;
      var s = Math.min(focusInfo.start || 0, maxLen);
      var e = Math.min(focusInfo.end || 0, maxLen);
      try {
        target.setSelectionRange(s, e);
      } catch (err) {
        // Ignore selection error
      }
    });
  }

  function handleRemotePagesSnapshot(payload) {
    if (!payload || !payload.pages) return;
    if (payload.isLocalOnly) return;

    var incomingPages = payload.pages;
    var incomingIds = Object.keys(incomingPages);
    if (incomingIds.length === 0) return;

    var focusInfo = captureActiveEditorFocus();
    var now = Date.now();

    // Preserve in-progress local typing in the exact field currently being edited
    var curPageId = state.currentPageId;
    var incomingCur = incomingPages[curPageId];
    if (incomingCur && focusInfo) {
      if (focusInfo.kind === 'title' && (now - state.lastLocalTitleEditAt) < 1500) {
        incomingCur.title = focusInfo.value;
      } else if (
        focusInfo.kind === 'block' &&
        state.lastLocalEditByBlock[focusInfo.blockId] &&
        (now - state.lastLocalEditByBlock[focusInfo.blockId]) < 1500
      ) {
        var matchBlk = incomingCur.blocks.find(function (b) { return b.id === focusInfo.blockId; });
        if (matchBlk) {
          matchBlk[focusInfo.field] = focusInfo.value;
        }
      }
    }

    state.workspace.pages = incomingPages;
    if (!state.workspace.pages[state.workspace.rootPageId]) {
      var fallbackRoot = incomingPages['page-home'] ? 'page-home' : incomingIds[0];
      state.workspace.rootPageId = fallbackRoot;
    }
    if (!state.workspace.pages[state.currentPageId]) {
      state.currentPageId = state.workspace.rootPageId;
    }

    persistWorkspace({ localOnly: true });
    renderAll();
    restoreActiveEditorFocus(focusInfo);

    if (payload.remoteUpdatedPageIds && payload.remoteUpdatedPageIds.length > 0) {
      el.saveStatusText.textContent = '실시간 반영됨';
      clearTimeout(handleRemotePagesSnapshot._timer);
      handleRemotePagesSnapshot._timer = setTimeout(function () {
        if (state.syncStatus === 'synced') {
          el.saveStatusText.textContent = '실시간 동기화됨';
        }
      }, 2000);
    }
  }

  function startRealtimeSync() {
    var sync = window.MGMRealtimeSync;
    if (!sync) {
      updateSyncStatusUI('local');
      return;
    }
    sync.connect({
      workspaceKey: PASSWORD_SHA256,
      initialWorkspace: state.workspace,
      onPagesSnapshot: handleRemotePagesSnapshot,
      onStatusChange: updateSyncStatusUI,
      onPresenceChange: updatePresenceUI
    });
  }

  function openSyncModal() {
    var cfg = window.MGM_FIREBASE_CONFIG || {};
    var html = '';
    if (state.syncStatus === 'synced' || state.syncStatus === 'syncing' || state.syncStatus === 'connecting') {
      html += '<div class="sync-badge live">● 실시간 공동 편집 연결됨</div>';
      html += '<p>모든 임원진의 수정 사항이 Firebase Firestore를 통해 <strong>실시간으로 자동 동기화</strong>됩니다.</p>';
      html += '<p>연결된 프로젝트: <code>' + escapeHtml(cfg.projectId || '-') + '</code><br/>현재 접속 인원: <strong>' + Math.max(1, state.onlineCount) + '명</strong></p>';
    } else if (state.syncStatus === 'error') {
      html += '<div class="sync-badge error">● 실시간 동기화 오류</div>';
      html += '<p>' + escapeHtml(state.syncError || '연결 중 문제가 발생했습니다.') + '</p>';
      html += '<p>네트워크 연결 또는 <code>FIREBASE_SETUP.md</code>의 Firestore 보안 규칙을 확인해 주세요.</p>';
    } else {
      html += '<div class="sync-badge local">● 현재 로컬 저장 모드</div>';
      html += '<p>아직 Firebase가 연결되지 않아 수정 내용이 <strong>현재 브라우저에만 저장</strong>됩니다.</p>';
      html += '<p>여러 임원진이 실시간으로 함께 수정하려면 아래 3단계만 설정하면 됩니다 (무료):</p>';
      html += '<ol class="sync-steps">';
      html += '<li>Firebase 콘솔에서 무료 프로젝트 및 <strong>Firestore Database</strong> 생성</li>';
      html += '<li>프로젝트의 <code>firebase-config.js</code>에 웹 앱 설정값 붙여넣기</li>';
      html += '<li><code>FIREBASE_SETUP.md</code>의 보안 규칙 적용 후 GitHub/Netlify에 반영</li>';
      html += '</ol>';
    }
    el.syncModalBody.innerHTML = html;
    el.syncModal.classList.remove('hidden');
  }

  function closeSyncModal() {
    el.syncModal.classList.add('hidden');
  }

  function pushUndo() {
    state.undoStack.push({
      workspace: clone(state.workspace),
      currentPageId: state.currentPageId
    });
    if (state.undoStack.length > 30) {
      state.undoStack.shift();
    }
    el.undoBtn.disabled = state.undoStack.length === 0;
  }

  function performUndo() {
    if (state.undoStack.length === 0) return;
    var snap = state.undoStack.pop();
    state.workspace = snap.workspace;
    state.currentPageId = state.workspace.pages[snap.currentPageId]
      ? snap.currentPageId
      : state.workspace.rootPageId;
    el.undoBtn.disabled = state.undoStack.length === 0;
    persistWorkspace({ mode: 'all' });
    renderAll();
    showToast('실행 취소되었습니다.');
  }

  function getCurrentPage() {
    return state.workspace.pages[state.currentPageId] || state.workspace.pages[state.workspace.rootPageId];
  }

  /* ==================== AUTH ==================== */
  function isAuthenticated() {
    return (
      sessionStorage.getItem(AUTH_SESSION_KEY) === PASSWORD_SHA256 ||
      localStorage.getItem(AUTH_LOCAL_KEY) === PASSWORD_SHA256
    );
  }

  function unlockApp() {
    el.authGate.classList.add('hidden');
    el.appShell.classList.remove('hidden');
    el.authPassword.value = '';
    el.authError.textContent = '';
    renderAll();
    startRealtimeSync();
  }

  function lockApp() {
    if (window.MGMRealtimeSync) {
      window.MGMRealtimeSync.disconnect();
    }
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(AUTH_LOCAL_KEY);
    closeAllPopovers();
    el.appShell.classList.add('hidden');
    el.authGate.classList.remove('hidden');
    el.authPassword.value = '';
    el.authError.textContent = '';
    setTimeout(function () {
      el.authPassword.focus();
    }, 40);
  }

  function initAuth() {
    el.togglePasswordBtn.addEventListener('click', function () {
      var isPwd = el.authPassword.type === 'password';
      el.authPassword.type = isPwd ? 'text' : 'password';
      el.togglePasswordBtn.title = isPwd ? '비밀번호 숨기기' : '비밀번호 보기';
      el.authPassword.focus();
    });

    el.authForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = el.authPassword.value.trim();
      var digest = sha256(input);
      if (digest === PASSWORD_SHA256) {
        sessionStorage.setItem(AUTH_SESSION_KEY, PASSWORD_SHA256);
        if (el.authRemember.checked) {
          localStorage.setItem(AUTH_LOCAL_KEY, PASSWORD_SHA256);
        } else {
          localStorage.removeItem(AUTH_LOCAL_KEY);
        }
        unlockApp();
      } else {
        el.authError.textContent = '비밀번호가 일치하지 않습니다. 다시 확인해 주세요.';
        el.authCard.classList.remove('shake');
        void el.authCard.offsetWidth;
        el.authCard.classList.add('shake');
        el.authPassword.select();
      }
    });

    el.lockBtn.addEventListener('click', function () {
      lockApp();
      showToast('워크스페이스가 잠겼습니다.');
    });

    if (isAuthenticated()) {
      unlockApp();
    } else {
      el.authGate.classList.remove('hidden');
      el.appShell.classList.add('hidden');
      setTimeout(function () {
        el.authPassword.focus();
      }, 60);
    }
  }

  /* ==================== THEME & SIDEBAR ==================== */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    if (theme === 'dark') {
      el.themeIconSun.classList.remove('hidden');
      el.themeIconMoon.classList.add('hidden');
    } else {
      el.themeIconSun.classList.add('hidden');
      el.themeIconMoon.classList.remove('hidden');
    }
  }

  function initTheme() {
    var saved = localStorage.getItem(THEME_KEY) || 'light';
    applyTheme(saved);
    el.themeToggleBtn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  }

  function setSidebarCollapsed(collapsed) {
    if (collapsed) {
      el.appShell.classList.add('sidebar-collapsed');
      el.sidebarBackdrop.classList.add('hidden');
    } else {
      el.appShell.classList.remove('sidebar-collapsed');
      if (window.innerWidth <= 860) {
        el.sidebarBackdrop.classList.remove('hidden');
      }
    }
  }

  /* ==================== PAGE & BLOCK OPERATIONS ==================== */
  function navigateToPage(pageId) {
    if (!state.workspace.pages[pageId]) return;
    state.currentPageId = pageId;
    closeAllPopovers();
    renderAll();
    el.editorScroll.scrollTop = 0;
    if (window.innerWidth <= 860) {
      setSidebarCollapsed(true);
    }
  }

  function createSubPage(parentId, title, insertLinkAfterBlockId) {
    pushUndo();
    var newPageId = genId('page');
    var parent = state.workspace.pages[parentId] || state.workspace.pages[state.workspace.rootPageId];
    state.workspace.pages[newPageId] = {
      id: newPageId,
      parentId: parent.id,
      title: title || '제목 없음',
      iconType: 'emoji',
      icon: '📄',
      cover: '',
      updatedAt: new Date().toISOString(),
      blocks: [
        { id: genId('blk'), type: 'text', text: '' }
      ]
    };

    var newBlock = {
      id: genId('blk'),
      type: 'page_link',
      pageId: newPageId
    };

    if (insertLinkAfterBlockId) {
      var idx = parent.blocks.findIndex(function (b) { return b.id === insertLinkAfterBlockId; });
      if (idx !== -1) {
        parent.blocks.splice(idx + 1, 0, newBlock);
      } else {
        parent.blocks.push(newBlock);
      }
    } else {
      parent.blocks.push(newBlock);
    }

    persistWorkspace({ pageIds: [parent.id, newPageId] });
    navigateToPage(newPageId);
    setTimeout(function () {
      el.pageTitleInput.focus();
      el.pageTitleInput.select();
    }, 30);
    showToast('새 하위 페이지가 생성되었습니다.');
    return newPageId;
  }

  function deletePage(pageId) {
    if (pageId === state.workspace.rootPageId) return;
    var target = state.workspace.pages[pageId];
    if (!target) return;
    if (!window.confirm('"' + (target.title || '제목 없음') + '" 페이지를 삭제할까요?')) return;

    pushUndo();
    // Remove page and any descendants
    var toDelete = [pageId];
    Object.keys(state.workspace.pages).forEach(function (id) {
      if (state.workspace.pages[id].parentId === pageId) {
        toDelete.push(id);
      }
    });

    toDelete.forEach(function (id) {
      delete state.workspace.pages[id];
    });

    // Clean up page_link blocks referencing deleted pages
    Object.keys(state.workspace.pages).forEach(function (id) {
      var p = state.workspace.pages[id];
      p.blocks = p.blocks.filter(function (b) {
        return !(b.type === 'page_link' && toDelete.indexOf(b.pageId) !== -1);
      });
    });

    if (toDelete.indexOf(state.currentPageId) !== -1) {
      state.currentPageId = state.workspace.rootPageId;
    }

    persistWorkspace({ mode: 'all' });
    renderAll();
    showToast('페이지가 삭제되었습니다.');
  }

  function makeBlock(type, overrides) {
    var base = { id: genId('blk'), type: type };
    if (type === 'todo') {
      base.checked = false;
      base.text = '';
    } else if (type === 'callout') {
      base.icon = 'megaphone';
      base.color = 'gray';
      base.text = '';
    } else if (type === 'toggle') {
      base.open = true;
      base.text = '';
      base.content = '';
    } else if (type === 'link') {
      base.title = '링크 제목';
      base.url = 'https://';
    } else if (type === 'divider') {
      // no text
    } else {
      base.text = '';
    }
    if (overrides) {
      Object.keys(overrides).forEach(function (k) { base[k] = overrides[k]; });
    }
    return base;
  }

  function insertBlockAfter(afterBlockId, type, overrides) {
    var page = getCurrentPage();
    if (type === 'page_link') {
      createSubPage(page.id, '제목 없음', afterBlockId);
      return null;
    }
    if (type === 'link' && !overrides) {
      openLinkModal({ mode: 'create', insertAfterId: afterBlockId });
      return null;
    }

    pushUndo();
    var blk = makeBlock(type, overrides);
    if (!afterBlockId) {
      page.blocks.push(blk);
    } else {
      var idx = page.blocks.findIndex(function (b) { return b.id === afterBlockId; });
      if (idx === -1) page.blocks.push(blk);
      else page.blocks.splice(idx + 1, 0, blk);
    }
    persistWorkspace();
    renderBlocks();
    updateProgressPill();
    focusBlock(blk.id, 'end');
    return blk;
  }

  function convertBlockType(blockId, newType) {
    var page = getCurrentPage();
    var idx = page.blocks.findIndex(function (b) { return b.id === blockId; });
    if (idx === -1) return;

    if (newType === 'page_link') {
      // Replace empty current block or insert after
      var existingText = (page.blocks[idx].text || '').replace(/^\/\S*/, '').trim();
      if (!existingText) {
        pushUndo();
        var newPageId = genId('page');
        state.workspace.pages[newPageId] = {
          id: newPageId,
          parentId: page.id,
          title: '제목 없음',
          iconType: 'emoji',
          icon: '📄',
          cover: '',
          updatedAt: new Date().toISOString(),
          blocks: [{ id: genId('blk'), type: 'text', text: '' }]
        };
        page.blocks[idx] = { id: page.blocks[idx].id, type: 'page_link', pageId: newPageId };
        persistWorkspace({ pageIds: [page.id, newPageId] });
        navigateToPage(newPageId);
        setTimeout(function () {
          el.pageTitleInput.focus();
          el.pageTitleInput.select();
        }, 30);
      } else {
        createSubPage(page.id, existingText, blockId);
      }
      return;
    }

    if (newType === 'link') {
      openLinkModal({ mode: 'replace', blockId: blockId });
      return;
    }

    pushUndo();
    var old = page.blocks[idx];
    var preservedText = (old.text || '');
    var fresh = makeBlock(newType);
    fresh.id = old.id;
    if (newType !== 'divider') {
      fresh.text = preservedText;
    }
    if (newType === 'callout' && old.type === 'callout') {
      fresh.icon = old.icon;
      fresh.color = old.color;
    }
    page.blocks[idx] = fresh;
    persistWorkspace();
    renderBlocks();
    updateProgressPill();
    focusBlock(fresh.id, 'end');
  }

  function deleteBlock(blockId, focusPrev) {
    var page = getCurrentPage();
    var idx = page.blocks.findIndex(function (b) { return b.id === blockId; });
    if (idx === -1) return;

    pushUndo();
    page.blocks.splice(idx, 1);
    if (page.blocks.length === 0) {
      page.blocks.push(makeBlock('text'));
    }
    persistWorkspace();
    renderBlocks();
    updateProgressPill();

    if (focusPrev) {
      var targetIdx = Math.max(0, idx - 1);
      focusBlock(page.blocks[targetIdx].id, 'end');
    }
  }

  function duplicateBlock(blockId) {
    var page = getCurrentPage();
    var idx = page.blocks.findIndex(function (b) { return b.id === blockId; });
    if (idx === -1) return;
    pushUndo();
    var copy = clone(page.blocks[idx]);
    copy.id = genId('blk');
    page.blocks.splice(idx + 1, 0, copy);
    persistWorkspace();
    renderBlocks();
    updateProgressPill();
    focusBlock(copy.id, 'end');
  }

  function moveBlockByOffset(blockId, delta) {
    var page = getCurrentPage();
    var idx = page.blocks.findIndex(function (b) { return b.id === blockId; });
    var target = idx + delta;
    if (idx === -1 || target < 0 || target >= page.blocks.length) return;
    pushUndo();
    var item = page.blocks.splice(idx, 1)[0];
    page.blocks.splice(target, 0, item);
    persistWorkspace();
    renderBlocks();
    focusBlock(blockId, 'end');
  }

  function reorderBlock(draggedId, targetId, position) {
    if (!draggedId || !targetId || draggedId === targetId) return;
    var page = getCurrentPage();
    var fromIdx = page.blocks.findIndex(function (b) { return b.id === draggedId; });
    var toIdx = page.blocks.findIndex(function (b) { return b.id === targetId; });
    if (fromIdx === -1 || toIdx === -1) return;

    pushUndo();
    var moved = page.blocks.splice(fromIdx, 1)[0];
    var newTargetIdx = page.blocks.findIndex(function (b) { return b.id === targetId; });
    var insertIdx = position === 'bottom' ? newTargetIdx + 1 : newTargetIdx;
    page.blocks.splice(insertIdx, 0, moved);
    persistWorkspace();
    renderBlocks();
  }

  function focusBlock(blockId, caretPos) {
    requestAnimationFrame(function () {
      var row = el.blockList.querySelector('.block-row[data-block-id="' + blockId + '"]');
      if (!row) return;
      var input = row.querySelector('.block-input');
      if (!input) return;
      input.focus();
      var len = input.value.length;
      if (caretPos === 'start') {
        input.setSelectionRange(0, 0);
      } else {
        input.setSelectionRange(len, len);
      }
    });
  }

  function focusAdjacentEditable(blockId, direction) {
    var rows = Array.prototype.slice.call(el.blockList.querySelectorAll('.block-row'));
    var idx = rows.findIndex(function (r) { return r.dataset.blockId === blockId; });
    if (idx === -1) return;
    var step = direction === 'up' ? -1 : 1;
    for (var i = idx + step; i >= 0 && i < rows.length; i += step) {
      var inp = rows[i].querySelector('.block-input');
      if (inp) {
        inp.focus();
        var len = inp.value.length;
        inp.setSelectionRange(len, len);
        return;
      }
    }
  }

  /* ==================== RENDERING ==================== */
  function renderAll() {
    el.workspaceNameLabel.textContent = state.workspace.workspaceName || '임원진 워크스페이스';
    renderSidebarTree();
    renderBreadcrumbs();
    renderPageHeader();
    renderBlocks();
    updateProgressPill();
  }

  function renderSidebarTree() {
    var rootId = state.workspace.rootPageId;
    var root = state.workspace.pages[rootId];
    if (!root) return;

    var html = '';
    function appendItem(page, isChild) {
      var activeClass = page.id === state.currentPageId ? ' active' : '';
      var childClass = isChild ? ' child' : '';
      var delBtn = isChild
        ? '<button type="button" class="tree-delete-btn" data-delete-page="' + page.id + '" title="페이지 삭제" aria-label="페이지 삭제">✕</button>'
        : '';
      html +=
        '<div class="tree-item' + activeClass + childClass + '" data-nav-page="' + page.id + '" role="button" tabindex="0">' +
        '<span class="tree-item-icon">' + renderIconHtml(page.iconType, page.icon) + '</span>' +
        '<span class="tree-item-title">' + escapeHtml(page.title || '제목 없음') + '</span>' +
        delBtn +
        '</div>';
    }

    appendItem(root, false);

    // Order children by appearance in root blocks first, then any remaining pages
    var orderedChildIds = [];
    root.blocks.forEach(function (b) {
      if (b.type === 'page_link' && b.pageId && state.workspace.pages[b.pageId] && orderedChildIds.indexOf(b.pageId) === -1) {
        orderedChildIds.push(b.pageId);
      }
    });
    Object.keys(state.workspace.pages).forEach(function (id) {
      if (id !== rootId && orderedChildIds.indexOf(id) === -1) {
        orderedChildIds.push(id);
      }
    });

    orderedChildIds.forEach(function (id) {
      appendItem(state.workspace.pages[id], true);
    });

    el.pageTree.innerHTML = html;
  }

  function renderBreadcrumbs() {
    var page = getCurrentPage();
    var chain = [];
    var curr = page;
    var guard = 0;
    while (curr && guard++ < 8) {
      chain.unshift(curr);
      curr = curr.parentId ? state.workspace.pages[curr.parentId] : null;
    }

    el.breadcrumbs.innerHTML = chain.map(function (p, i) {
      var isLast = i === chain.length - 1;
      var btn =
        '<button type="button" class="crumb-btn' + (isLast ? ' current' : '') + '" data-nav-page="' + p.id + '">' +
        '<span class="tree-item-icon">' + renderIconHtml(p.iconType, p.icon) + '</span>' +
        '<span>' + escapeHtml(p.title || '제목 없음') + '</span>' +
        '</button>';
      return isLast ? btn : btn + '<span class="crumb-sep">/</span>';
    }).join('');
  }

  function renderPageHeader() {
    var page = getCurrentPage();
    el.pageIconBtn.innerHTML = renderIconHtml(page.iconType, page.icon);
    el.pageTitleInput.value = page.title || '';
    autoResize(el.pageTitleInput);
    document.title = (page.title || '제목 없음') + ' — 임원진 워크스페이스';
    el.pageUpdatedAt.textContent = '마지막 수정: ' + formatDateTime(page.updatedAt);

    if (page.cover) {
      el.pageCover.style.background = page.cover;
      el.pageCover.classList.remove('hidden');
      el.toggleCoverBtn.textContent = '커버 숨기기';
    } else {
      el.pageCover.classList.add('hidden');
      el.toggleCoverBtn.textContent = '커버 추가';
    }

    if (page.externalUrl) {
      el.pageExternalLink.href = page.externalUrl;
      el.pageExternalLink.classList.remove('hidden');
    } else {
      el.pageExternalLink.classList.add('hidden');
    }
  }

  function updateProgressPill() {
    var page = getCurrentPage();
    var todos = page.blocks.filter(function (b) { return b.type === 'todo'; });
    if (todos.length === 0) {
      el.todoProgressPill.classList.add('hidden');
      return;
    }
    var done = todos.filter(function (b) { return !!b.checked; }).length;
    el.todoProgressPill.textContent = '할 일 ' + done + '/' + todos.length;
    el.todoProgressPill.classList.remove('hidden');
  }

  function renderBlocks() {
    var page = getCurrentPage();
    el.blockList.innerHTML = '';

    page.blocks.forEach(function (blk) {
      var row = createBlockElement(blk);
      el.blockList.appendChild(row);
    });

    // Resize all textareas after DOM insertion
    var textareas = el.blockList.querySelectorAll('textarea');
    for (var i = 0; i < textareas.length; i++) {
      autoResize(textareas[i]);
    }
  }

  function createBlockElement(blk) {
    var row = document.createElement('div');
    row.className = 'block-row';
    row.dataset.blockId = blk.id;
    row.dataset.type = blk.type;
    row.setAttribute('role', 'listitem');

    // Left gutter (+ and drag/menu handle)
    var gutter = document.createElement('div');
    gutter.className = 'block-gutter';
    gutter.innerHTML =
      '<button type="button" class="gutter-btn add-below-btn" title="아래에 블록 추가" aria-label="아래에 블록 추가">' +
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>' +
      '</button>' +
      '<button type="button" class="gutter-btn drag-handle" draggable="true" title="드래그하여 이동 / 클릭하여 메뉴 열기" aria-label="블록 메뉴 및 이동">' +
      '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><circle cx="5.5" cy="3.5" r="1.2"/><circle cx="10.5" cy="3.5" r="1.2"/><circle cx="5.5" cy="8" r="1.2"/><circle cx="10.5" cy="8" r="1.2"/><circle cx="5.5" cy="12.5" r="1.2"/><circle cx="10.5" cy="12.5" r="1.2"/></svg>' +
      '</button>';

    var addBtn = gutter.querySelector('.add-below-btn');
    addBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openSlashMenu('insertAfter', blk.id, addBtn.getBoundingClientRect(), '');
    });

    var handleBtn = gutter.querySelector('.drag-handle');
    handleBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openBlockMenu(blk.id, handleBtn.getBoundingClientRect());
    });

    // Drag & Drop handlers
    handleBtn.addEventListener('dragstart', function (e) {
      state.dragBlockId = blk.id;
      row.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', blk.id);
    });
    handleBtn.addEventListener('dragend', function () {
      state.dragBlockId = null;
      row.classList.remove('dragging');
      clearDragOverStyles();
    });

    row.addEventListener('dragover', function (e) {
      if (!state.dragBlockId || state.dragBlockId === blk.id) return;
      e.preventDefault();
      clearDragOverStyles();
      var rect = row.getBoundingClientRect();
      var isBottom = (e.clientY - rect.top) > rect.height / 2;
      row.classList.add(isBottom ? 'drag-over-bottom' : 'drag-over-top');
    });

    row.addEventListener('dragleave', function () {
      row.classList.remove('drag-over-top', 'drag-over-bottom');
    });

    row.addEventListener('drop', function (e) {
      e.preventDefault();
      if (!state.dragBlockId || state.dragBlockId === blk.id) return;
      var rect = row.getBoundingClientRect();
      var isBottom = (e.clientY - rect.top) > rect.height / 2;
      clearDragOverStyles();
      reorderBlock(state.dragBlockId, blk.id, isBottom ? 'bottom' : 'top');
    });

    row.appendChild(gutter);

    // Block body
    var body = document.createElement('div');
    body.className = 'block-body';

    if (blk.type === 'callout') {
      var box = document.createElement('div');
      box.className = 'callout-box color-' + (blk.color || 'gray');

      var iconBtn = document.createElement('button');
      iconBtn.type = 'button';
      iconBtn.className = 'callout-icon-btn';
      iconBtn.title = '콜아웃 아이콘 변경';
      iconBtn.innerHTML = renderIconHtml(blk.icon === 'megaphone' ? 'svg' : 'emoji', blk.icon || 'megaphone');
      iconBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        openIconPicker({ kind: 'callout', blockId: blk.id }, iconBtn.getBoundingClientRect());
      });

      var ta = createBlockTextarea(blk, '공지 또는 강조할 내용을 입력하세요...');
      box.appendChild(iconBtn);
      box.appendChild(ta);
      body.appendChild(box);
    } else if (blk.type === 'todo') {
      var wrap = document.createElement('div');
      wrap.className = 'todo-wrap' + (blk.checked ? ' checked' : '');

      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'todo-checkbox';
      cb.checked = !!blk.checked;
      cb.setAttribute('aria-label', '완료 표시');
      cb.addEventListener('change', function () {
        blk.checked = cb.checked;
        wrap.classList.toggle('checked', blk.checked);
        persistWorkspace();
        updateProgressPill();
      });

      var todoTa = createBlockTextarea(blk, '할 일을 입력하세요...');
      wrap.appendChild(cb);
      wrap.appendChild(todoTa);
      body.appendChild(wrap);
    } else if (blk.type === 'bullet') {
      var bWrap = document.createElement('div');
      bWrap.className = 'bullet-wrap';
      var dot = document.createElement('span');
      dot.className = 'bullet-dot';
      var bTa = createBlockTextarea(blk, '목록 항목...');
      bWrap.appendChild(dot);
      bWrap.appendChild(bTa);
      body.appendChild(bWrap);
    } else if (blk.type === 'toggle') {
      var tWrap = document.createElement('div');
      tWrap.className = 'toggle-wrap' + (blk.open ? ' open' : '');

      var head = document.createElement('div');
      head.className = 'toggle-head';

      var chev = document.createElement('button');
      chev.type = 'button';
      chev.className = 'toggle-chevron-btn';
      chev.title = '토글 접기/펼치기';
      chev.innerHTML = '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor"><path d="M5.5 3.5L11 8l-5.5 4.5V3.5z"/></svg>';
      chev.addEventListener('click', function () {
        blk.open = !blk.open;
        tWrap.classList.toggle('open', blk.open);
        tBody.classList.toggle('hidden', !blk.open);
        if (blk.open) autoResize(contentTa);
        persistWorkspace();
      });

      var tTitleTa = createBlockTextarea(blk, '토글 제목...');
      head.appendChild(chev);
      head.appendChild(tTitleTa);

      var tBody = document.createElement('div');
      tBody.className = 'toggle-body' + (blk.open ? '' : ' hidden');
      var contentTa = document.createElement('textarea');
      contentTa.className = 'toggle-content-input';
      contentTa.rows = 1;
      contentTa.placeholder = '토글 안의 세부 내용을 입력하세요...';
      contentTa.value = blk.content || '';
      contentTa.addEventListener('input', function () {
        blk.content = contentTa.value;
        state.lastLocalEditByBlock[blk.id] = Date.now();
        autoResize(contentTa);
        persistWorkspace({ debounced: true });
      });
      tBody.appendChild(contentTa);

      tWrap.appendChild(head);
      tWrap.appendChild(tBody);
      body.appendChild(tWrap);
    } else if (blk.type === 'page_link') {
      var targetPage = state.workspace.pages[blk.pageId];
      var linkRow = document.createElement('div');
      linkRow.className = 'page-link-row';
      linkRow.setAttribute('role', 'button');
      linkRow.setAttribute('tabindex', '0');

      var iconSpan = document.createElement('span');
      iconSpan.className = 'page-link-icon';
      iconSpan.innerHTML = targetPage
        ? renderIconHtml(targetPage.iconType, targetPage.icon)
        : '📄';

      var titleSpan = document.createElement('span');
      titleSpan.className = 'page-link-title';
      titleSpan.textContent = targetPage ? (targetPage.title || '제목 없음') : '삭제된 페이지';

      var actions = document.createElement('div');
      actions.className = 'page-link-actions';
      var extUrl = blk.externalUrl || (targetPage && targetPage.externalUrl);
      if (extUrl) {
        var extA = document.createElement('a');
        extA.className = 'mini-link-pill';
        extA.href = extUrl;
        extA.target = '_blank';
        extA.rel = 'noopener noreferrer';
        extA.textContent = '노션 원본 ↗';
        extA.addEventListener('click', function (e) { e.stopPropagation(); });
        actions.appendChild(extA);
      }

      linkRow.appendChild(iconSpan);
      linkRow.appendChild(titleSpan);
      linkRow.appendChild(actions);

      linkRow.addEventListener('click', function () {
        if (targetPage) {
          navigateToPage(targetPage.id);
        } else {
          showToast('연결된 페이지를 찾을 수 없습니다.');
        }
      });
      linkRow.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (targetPage) navigateToPage(targetPage.id);
        }
      });
      body.appendChild(linkRow);
    } else if (blk.type === 'link') {
      var card = document.createElement('a');
      card.className = 'link-card';
      card.href = blk.url || '#';
      card.target = '_blank';
      card.rel = 'noopener noreferrer';

      var main = document.createElement('div');
      main.className = 'link-card-main';
      main.innerHTML =
        '<div class="link-card-title">🔗 ' + escapeHtml(blk.title || blk.url || '링크') + '</div>' +
        '<div class="link-card-url">' + escapeHtml(blk.url || '') + '</div>';

      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'link-card-edit';
      editBtn.textContent = '수정';
      editBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openLinkModal({ mode: 'edit', blockId: blk.id });
      });

      card.appendChild(main);
      card.appendChild(editBtn);
      body.appendChild(card);
    } else if (blk.type === 'divider') {
      var line = document.createElement('div');
      line.className = 'divider-line';
      body.appendChild(line);
    } else {
      var placeholder =
        blk.type === 'h1' ? '제목 1' :
        blk.type === 'h2' ? '제목 2' :
        blk.type === 'h3' ? '제목 3' :
        "내용을 입력하거나 '/'를 눌러 명령어를 열어보세요...";
      body.appendChild(createBlockTextarea(blk, placeholder));
    }

    row.appendChild(body);
    return row;
  }

  function createBlockTextarea(blk, placeholder) {
    var ta = document.createElement('textarea');
    ta.className = 'block-input';
    ta.rows = 1;
    ta.placeholder = placeholder || '';
    ta.value = blk.text || '';

    ta.addEventListener('input', function () {
      blk.text = ta.value;
      state.lastLocalEditByBlock[blk.id] = Date.now();
      autoResize(ta);
      persistWorkspace({ debounced: true });

      // Markdown shortcuts on space (only when text block)
      if (blk.type === 'text') {
        var val = ta.value;
        if (val === '# ') { blk.text = ''; convertBlockType(blk.id, 'h1'); return; }
        if (val === '## ') { blk.text = ''; convertBlockType(blk.id, 'h2'); return; }
        if (val === '### ') { blk.text = ''; convertBlockType(blk.id, 'h3'); return; }
        if (val === '[] ' || val === '- [ ] ') { blk.text = ''; convertBlockType(blk.id, 'todo'); return; }
        if (val === '- ' || val === '* ') { blk.text = ''; convertBlockType(blk.id, 'bullet'); return; }
        if (val === '> ') { blk.text = ''; convertBlockType(blk.id, 'toggle'); return; }
        if (val === '---') { blk.text = ''; convertBlockType(blk.id, 'divider'); return; }
      }

      // Slash command detection
      if (ta.value.startsWith('/')) {
        var query = ta.value.slice(1).trim();
        openSlashMenu('replace', blk.id, ta.getBoundingClientRect(), query);
      } else if (state.slashContext && state.slashContext.mode === 'replace' && state.slashContext.blockId === blk.id) {
        closeAllPopovers();
      }
    });

    ta.addEventListener('keydown', function (e) {
      // Ignore Korean IME composition events
      if (e.isComposing || e.keyCode === 229) return;

      // Slash menu keyboard navigation
      if (state.slashContext && state.slashContext.blockId === blk.id) {
        var items = getFilteredBlockTypes(state.slashContext.filter);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          state.slashContext.selectedIndex = (state.slashContext.selectedIndex + 1) % Math.max(1, items.length);
          renderSlashMenuItems();
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          state.slashContext.selectedIndex = (state.slashContext.selectedIndex - 1 + items.length) % Math.max(1, items.length);
          renderSlashMenuItems();
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          var chosen = items[state.slashContext.selectedIndex];
          if (chosen) applySlashSelection(chosen.type);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          closeAllPopovers();
          return;
        }
      }

      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        // If empty todo/bullet, revert to text instead of spawning another
        if ((blk.type === 'todo' || blk.type === 'bullet') && !ta.value.trim()) {
          convertBlockType(blk.id, 'text');
          return;
        }
        var nextType = (blk.type === 'todo' || blk.type === 'bullet') ? blk.type : 'text';
        insertBlockAfter(blk.id, nextType);
        return;
      }

      if (e.key === 'Backspace' && ta.value === '' && ta.selectionStart === 0 && ta.selectionEnd === 0) {
        e.preventDefault();
        if (blk.type !== 'text') {
          convertBlockType(blk.id, 'text');
        } else {
          var page = getCurrentPage();
          if (page.blocks.length > 1) {
            deleteBlock(blk.id, true);
          }
        }
        return;
      }

      if (e.key === 'ArrowUp' && ta.selectionStart === 0) {
        e.preventDefault();
        focusAdjacentEditable(blk.id, 'up');
      } else if (e.key === 'ArrowDown' && ta.selectionStart === ta.value.length) {
        e.preventDefault();
        focusAdjacentEditable(blk.id, 'down');
      }
    });

    return ta;
  }

  function clearDragOverStyles() {
    var rows = el.blockList.querySelectorAll('.block-row');
    for (var i = 0; i < rows.length; i++) {
      rows[i].classList.remove('drag-over-top', 'drag-over-bottom');
    }
  }

  /* ==================== SLASH MENU ==================== */
  function getFilteredBlockTypes(query) {
    var q = (query || '').toLowerCase();
    if (!q) return BLOCK_TYPES;
    return BLOCK_TYPES.filter(function (item) {
      return (
        item.label.toLowerCase().indexOf(q) !== -1 ||
        item.keywords.toLowerCase().indexOf(q) !== -1
      );
    });
  }

  function openSlashMenu(mode, blockId, anchorRect, filter) {
    closeAllPopovers();
    state.slashContext = {
      mode: mode,
      blockId: blockId,
      filter: filter || '',
      selectedIndex: 0
    };
    renderSlashMenuItems();
    positionMenu(el.slashMenu, anchorRect);
  }

  function renderSlashMenuItems() {
    if (!state.slashContext) return;
    var items = getFilteredBlockTypes(state.slashContext.filter);
    if (items.length === 0) {
      el.slashMenuList.innerHTML = '<div style="padding:10px 8px;font-size:12.5px;color:var(--text-muted)">일치하는 블록이 없습니다.</div>';
      return;
    }
    if (state.slashContext.selectedIndex >= items.length) {
      state.slashContext.selectedIndex = 0;
    }
    el.slashMenuList.innerHTML = items.map(function (item, idx) {
      var sel = idx === state.slashContext.selectedIndex ? ' selected' : '';
      return (
        '<button type="button" class="menu-item' + sel + '" data-slash-type="' + item.type + '">' +
        '<span class="menu-item-icon">' + item.icon + '</span>' +
        '<span class="menu-item-text">' +
        '<span>' + item.label + '</span>' +
        '<span class="menu-item-sub">' + item.sub + '</span>' +
        '</span>' +
        '</button>'
      );
    }).join('');
  }

  function applySlashSelection(type) {
    if (!state.slashContext) return;
    var ctx = state.slashContext;
    closeAllPopovers();

    if (ctx.mode === 'replace') {
      var page = getCurrentPage();
      var blk = page.blocks.find(function (b) { return b.id === ctx.blockId; });
      if (blk) {
        blk.text = '';
        convertBlockType(blk.id, type);
      }
    } else {
      insertBlockAfter(ctx.blockId, type);
    }
  }

  /* ==================== BLOCK CONTEXT MENU ==================== */
  function openBlockMenu(blockId, anchorRect) {
    closeAllPopovers();
    var page = getCurrentPage();
    var blk = page.blocks.find(function (b) { return b.id === blockId; });
    if (!blk) return;

    state.blockMenuBlockId = blockId;

    var html = '<div class="menu-header">블록 작업</div>';
    html += '<button type="button" class="menu-item" data-block-action="duplicate"><span>복제</span></button>';
    html += '<button type="button" class="menu-item" data-block-action="up"><span>위로 이동</span></button>';
    html += '<button type="button" class="menu-item" data-block-action="down"><span>아래로 이동</span></button>';
    html += '<button type="button" class="menu-item danger" data-block-action="delete"><span>삭제</span></button>';

    if (blk.type === 'callout') {
      html += '<div class="menu-divider"></div><div class="menu-header">콜아웃 배경색</div><div class="color-swatches">';
      CALLOUT_COLORS.forEach(function (c) {
        html += '<button type="button" class="color-swatch" data-callout-color="' + c.id + '" title="' + c.label + '" style="background:' + c.bg + '"></button>';
      });
      html += '</div>';
    }

    if (blk.type !== 'page_link' && blk.type !== 'link') {
      html += '<div class="menu-divider"></div><div class="menu-header">유형 전환</div>';
      ['text', 'h1', 'h2', 'h3', 'todo', 'bullet', 'callout', 'toggle'].forEach(function (t) {
        var meta = BLOCK_TYPES.find(function (m) { return m.type === t; });
        html +=
          '<button type="button" class="menu-item" data-convert-type="' + t + '">' +
          '<span class="menu-item-icon">' + meta.icon + '</span><span>' + meta.label + '</span>' +
          '</button>';
      });
    }

    el.blockMenuContent.innerHTML = html;
    positionMenu(el.blockMenu, anchorRect);
  }

  /* ==================== ICON PICKER ==================== */
  function openIconPicker(target, anchorRect) {
    closeAllPopovers();
    state.iconTarget = target;
    el.iconPickerGrid.innerHTML = ICON_CHOICES.map(function (c, i) {
      var content = c.type === 'svg' ? MEGAPHONE_SVG : c.value;
      return '<button type="button" class="icon-choice" data-icon-idx="' + i + '" title="' + c.label + '">' + content + '</button>';
    }).join('');
    positionMenu(el.iconPicker, anchorRect);
  }

  /* ==================== LINK MODAL ==================== */
  function openLinkModal(ctx) {
    state.linkModalContext = ctx;
    if (ctx.mode === 'edit') {
      var page = getCurrentPage();
      var blk = page.blocks.find(function (b) { return b.id === ctx.blockId; });
      el.linkModalTitle.textContent = '링크 수정';
      el.linkTitleInput.value = (blk && blk.title) || '';
      el.linkUrlInput.value = (blk && blk.url) || 'https://';
    } else {
      el.linkModalTitle.textContent = '외부 링크 추가';
      el.linkTitleInput.value = '';
      el.linkUrlInput.value = 'https://';
    }
    el.linkModal.classList.remove('hidden');
    setTimeout(function () { el.linkTitleInput.focus(); }, 30);
  }

  function closeLinkModal() {
    el.linkModal.classList.add('hidden');
    state.linkModalContext = null;
  }

  /* ==================== SEARCH ==================== */
  function runSearch(query) {
    var q = (query || '').trim().toLowerCase();
    if (!q) {
      el.searchResultsBox.classList.add('hidden');
      el.searchResultsBox.innerHTML = '';
      return;
    }

    var results = [];
    Object.keys(state.workspace.pages).forEach(function (id) {
      var p = state.workspace.pages[id];
      var titleMatch = (p.title || '').toLowerCase().indexOf(q) !== -1;
      var matchedSnippet = '';
      for (var i = 0; i < p.blocks.length; i++) {
        var b = p.blocks[i];
        var txt = (b.text || b.title || '') + ' ' + (b.content || '');
        if (txt.toLowerCase().indexOf(q) !== -1) {
          matchedSnippet = txt.trim();
          break;
        }
      }
      if (titleMatch || matchedSnippet) {
        results.push({ page: p, snippet: matchedSnippet || '페이지 제목 일치' });
      }
    });

    if (results.length === 0) {
      el.searchResultsBox.innerHTML = '<div style="padding:8px;font-size:12.5px;color:var(--text-muted)">검색 결과가 없습니다.</div>';
    } else {
      el.searchResultsBox.innerHTML = results.map(function (r) {
        return (
          '<button type="button" class="search-result-item" data-nav-page="' + r.page.id + '">' +
          '<span class="search-result-title">' + escapeHtml(r.page.title || '제목 없음') + '</span>' +
          '<span class="search-result-snippet">' + escapeHtml(r.snippet) + '</span>' +
          '</button>'
        );
      }).join('');
    }
    el.searchResultsBox.classList.remove('hidden');
  }

  /* ==================== JSON BACKUP & RESET ==================== */
  function exportJson() {
    var dataStr = JSON.stringify(state.workspace, null, 2);
    var blob = new Blob([dataStr], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var datePart = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = '임원진-워크스페이스-' + datePart + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('JSON 백업 파일이 다운로드되었습니다.');
  }

  function importJsonFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (e) {
      try {
        var parsed = JSON.parse(e.target.result);
        if (!parsed || !parsed.pages || !parsed.rootPageId || !parsed.pages[parsed.rootPageId]) {
          throw new Error('Invalid format');
        }
        pushUndo();
        state.workspace = parsed;
        state.currentPageId = parsed.rootPageId;
        persistWorkspace({ mode: 'all' });
        renderAll();
        showToast('JSON 백업을 성공적으로 불러왔습니다.');
      } catch (err) {
        showToast('올바른 워크스페이스 JSON 파일이 아닙니다.');
      }
    };
    reader.readAsText(file);
  }

  function resetWorkspace() {
    if (!window.confirm('현재 작성한 내용을 초기 임원진 템플릿으로 되돌릴까요?\n(실행 취소 버튼으로 복구할 수 있습니다.)')) {
      return;
    }
    pushUndo();
    state.workspace = clone(window.MGM_DEFAULT_DATA);
    state.currentPageId = state.workspace.rootPageId;
    persistWorkspace({ mode: 'all' });
    renderAll();
    showToast('초기 템플릿으로 재설정되었습니다.');
  }

  /* ==================== EVENT WIRING ==================== */
  function bindEvents() {
    // Sidebar open / close
    el.sidebarCloseBtn.addEventListener('click', function () { setSidebarCollapsed(true); });
    el.sidebarOpenBtn.addEventListener('click', function () {
      var collapsed = el.appShell.classList.contains('sidebar-collapsed');
      setSidebarCollapsed(!collapsed);
    });
    el.sidebarBackdrop.addEventListener('click', function () { setSidebarCollapsed(true); });
    el.workspaceHomeBtn.addEventListener('click', function () {
      navigateToPage(state.workspace.rootPageId);
    });

    // Sidebar page tree delegation
    el.pageTree.addEventListener('click', function (e) {
      var del = e.target.closest('[data-delete-page]');
      if (del) {
        e.stopPropagation();
        deletePage(del.dataset.deletePage);
        return;
      }
      var nav = e.target.closest('[data-nav-page]');
      if (nav) navigateToPage(nav.dataset.navPage);
    });

    el.breadcrumbs.addEventListener('click', function (e) {
      var nav = e.target.closest('[data-nav-page]');
      if (nav) navigateToPage(nav.dataset.navPage);
    });

    el.addPageSidebarBtn.addEventListener('click', function () {
      createSubPage(state.workspace.rootPageId, '제목 없음');
    });

    // Search
    el.sidebarSearchInput.addEventListener('input', function () {
      runSearch(el.sidebarSearchInput.value);
    });
    el.searchResultsBox.addEventListener('click', function (e) {
      var nav = e.target.closest('[data-nav-page]');
      if (nav) {
        navigateToPage(nav.dataset.navPage);
        el.sidebarSearchInput.value = '';
        el.searchResultsBox.classList.add('hidden');
      }
    });

    // Backup & Reset
    el.exportJsonBtn.addEventListener('click', exportJson);
    el.importJsonBtn.addEventListener('click', function () {
      el.importJsonInput.value = '';
      el.importJsonInput.click();
    });
    el.importJsonInput.addEventListener('change', function () {
      importJsonFile(el.importJsonInput.files[0]);
    });
    el.resetDataBtn.addEventListener('click', resetWorkspace);

    // Undo
    el.undoBtn.addEventListener('click', performUndo);
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        var tag = document.activeElement && document.activeElement.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
          performUndo();
        }
      }
    });

    // Page title editing
    el.pageTitleInput.addEventListener('input', function () {
      var page = getCurrentPage();
      page.title = el.pageTitleInput.value;
      state.lastLocalTitleEditAt = Date.now();
      autoResize(el.pageTitleInput);
      document.title = (page.title || '제목 없음') + ' — 임원진 워크스페이스';
      persistWorkspace({ debounced: true });
      renderSidebarTree();
      renderBreadcrumbs();
    });

    el.pageTitleInput.addEventListener('keydown', function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        var page = getCurrentPage();
        if (page.blocks.length > 0) {
          focusBlock(page.blocks[0].id, 'start');
        } else {
          insertBlockAfter(null, 'text');
        }
      }
    });

    // Page Icon & Cover
    el.pageIconBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openIconPicker({ kind: 'page', pageId: state.currentPageId }, el.pageIconBtn.getBoundingClientRect());
    });
    el.changeIconBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openIconPicker({ kind: 'page', pageId: state.currentPageId }, el.pageIconBtn.getBoundingClientRect());
    });

    el.toggleCoverBtn.addEventListener('click', function () {
      var page = getCurrentPage();
      pushUndo();
      page.cover = page.cover ? '' : COVER_PRESETS[0];
      persistWorkspace();
      renderPageHeader();
    });
    el.changeCoverBtn.addEventListener('click', function () {
      var page = getCurrentPage();
      var idx = COVER_PRESETS.indexOf(page.cover);
      page.cover = COVER_PRESETS[(idx + 1) % COVER_PRESETS.length];
      persistWorkspace();
      renderPageHeader();
    });
    el.removeCoverBtn.addEventListener('click', function () {
      var page = getCurrentPage();
      pushUndo();
      page.cover = '';
      persistWorkspace();
      renderPageHeader();
    });

    // Quick add chips
    document.querySelector('.quick-add-bar').addEventListener('click', function (e) {
      var chip = e.target.closest('[data-add-type]');
      if (!chip) return;
      var page = getCurrentPage();
      var lastId = page.blocks.length ? page.blocks[page.blocks.length - 1].id : null;
      insertBlockAfter(lastId, chip.dataset.addType);
    });

    // Bottom spacer click to append/focus text block
    el.canvasBottomSpacer.addEventListener('click', function () {
      var page = getCurrentPage();
      var last = page.blocks[page.blocks.length - 1];
      if (last && last.type === 'text' && !last.text) {
        focusBlock(last.id, 'end');
      } else {
        insertBlockAfter(last ? last.id : null, 'text');
      }
    });

    // Slash menu clicks
    el.slashMenuList.addEventListener('click', function (e) {
      var item = e.target.closest('[data-slash-type]');
      if (item) applySlashSelection(item.dataset.slashType);
    });

    // Block context menu clicks
    el.blockMenuContent.addEventListener('click', function (e) {
      var id = state.blockMenuBlockId;
      if (!id) return;

      var actionBtn = e.target.closest('[data-block-action]');
      if (actionBtn) {
        var act = actionBtn.dataset.blockAction;
        closeAllPopovers();
        if (act === 'duplicate') duplicateBlock(id);
        else if (act === 'up') moveBlockByOffset(id, -1);
        else if (act === 'down') moveBlockByOffset(id, 1);
        else if (act === 'delete') deleteBlock(id, true);
        return;
      }

      var colorBtn = e.target.closest('[data-callout-color]');
      if (colorBtn) {
        var page = getCurrentPage();
        var blk = page.blocks.find(function (b) { return b.id === id; });
        if (blk) {
          pushUndo();
          blk.color = colorBtn.dataset.calloutColor;
          persistWorkspace();
          renderBlocks();
        }
        closeAllPopovers();
        return;
      }

      var convBtn = e.target.closest('[data-convert-type]');
      if (convBtn) {
        var nextType = convBtn.dataset.convertType;
        closeAllPopovers();
        convertBlockType(id, nextType);
      }
    });

    // Icon picker clicks
    el.iconPickerGrid.addEventListener('click', function (e) {
      var choiceBtn = e.target.closest('[data-icon-idx]');
      if (!choiceBtn || !state.iconTarget) return;
      var chosen = ICON_CHOICES[Number(choiceBtn.dataset.iconIdx)];
      if (!chosen) return;

      pushUndo();
      if (state.iconTarget.kind === 'page') {
        var page = state.workspace.pages[state.iconTarget.pageId];
        if (page) {
          page.iconType = chosen.type;
          page.icon = chosen.value;
          persistWorkspace();
          renderAll();
        }
      } else if (state.iconTarget.kind === 'callout') {
        var curPage = getCurrentPage();
        var blk = curPage.blocks.find(function (b) { return b.id === state.iconTarget.blockId; });
        if (blk) {
          blk.icon = chosen.value;
          persistWorkspace();
          renderBlocks();
        }
      }
      closeAllPopovers();
    });

    // Link modal
    el.linkModalClose.addEventListener('click', closeLinkModal);
    el.linkModalCancel.addEventListener('click', closeLinkModal);
    el.linkModal.addEventListener('click', function (e) {
      if (e.target === el.linkModal) closeLinkModal();
    });
    el.linkModalForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var title = el.linkTitleInput.value.trim();
      var url = el.linkUrlInput.value.trim();
      if (!url) return;
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

      var ctx = state.linkModalContext;
      var page = getCurrentPage();
      pushUndo();

      if (ctx.mode === 'edit') {
        var existing = page.blocks.find(function (b) { return b.id === ctx.blockId; });
        if (existing) {
          existing.title = title || url;
          existing.url = url;
        }
      } else if (ctx.mode === 'replace') {
        var idx = page.blocks.findIndex(function (b) { return b.id === ctx.blockId; });
        if (idx !== -1) {
          page.blocks[idx] = makeBlock('link', { id: page.blocks[idx].id, title: title || url, url: url });
        }
      } else {
        var newBlk = makeBlock('link', { title: title || url, url: url });
        if (!ctx.insertAfterId) {
          page.blocks.push(newBlk);
        } else {
          var pos = page.blocks.findIndex(function (b) { return b.id === ctx.insertAfterId; });
          if (pos === -1) page.blocks.push(newBlk);
          else page.blocks.splice(pos + 1, 0, newBlk);
        }
      }

      persistWorkspace();
      closeLinkModal();
      renderBlocks();
      showToast('링크가 저장되었습니다.');
    });

    // Sync modal
    el.syncStatusBtn.addEventListener('click', openSyncModal);
    el.syncModalClose.addEventListener('click', closeSyncModal);
    el.syncModalOk.addEventListener('click', closeSyncModal);
    el.syncModal.addEventListener('click', function (e) {
      if (e.target === el.syncModal) closeSyncModal();
    });

    // Global click-outside to close popovers
    document.addEventListener('click', function (e) {
      if (
        !e.target.closest('.floating-menu') &&
        !e.target.closest('.gutter-btn') &&
        !e.target.closest('.callout-icon-btn') &&
        !e.target.closest('#pageIconBtn') &&
        !e.target.closest('#changeIconBtn')
      ) {
        closeAllPopovers();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAllPopovers();
        closeLinkModal();
        closeSyncModal();
      }
    });

    // Default collapsed sidebar on narrow mobile screens
    if (window.innerWidth <= 860) {
      setSidebarCollapsed(true);
    }
  }

  /* ==================== INIT ==================== */
  loadWorkspace();
  initTheme();
  bindEvents();
  initAuth();
})();
