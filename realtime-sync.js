(function (global) {
  'use strict';

  var CLIENT_ID = 'client-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  var DEBOUNCE_MS = 350;
  var PRESENCE_INTERVAL_MS = 25000;
  var PRESENCE_TTL_MS = 75000;

  var db = null;
  var workspaceKey = null;
  var unsubPages = null;
  var unsubPresence = null;
  var presenceTimer = null;
  var saveTimers = {};
  var seededOnce = false;
  var currentStatus = 'local'; // 'local' | 'connecting' | 'synced' | 'syncing' | 'error'
  var lastErrorMessage = '';
  var callbacks = {
    onPagesSnapshot: null,
    onStatusChange: null,
    onPresenceChange: null
  };

  function isConfigured() {
    var cfg = global.MGM_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.appId) return false;
    if (String(cfg.apiKey).indexOf('YOUR_') === 0) return false;
    if (String(cfg.projectId).indexOf('YOUR_') === 0) return false;
    return true;
  }

  function setStatus(status, errorMsg) {
    currentStatus = status;
    lastErrorMessage = errorMsg || '';
    if (typeof callbacks.onStatusChange === 'function') {
      callbacks.onStatusChange(status, lastErrorMessage);
    }
  }

  function pagesCol() {
    return db.collection('workspaces').doc(workspaceKey).collection('pages');
  }

  function presenceCol() {
    return db.collection('workspaces').doc(workspaceKey).collection('presence');
  }

  function sanitizePageForCloud(page) {
    return {
      id: page.id,
      parentId: page.parentId || null,
      title: page.title || '',
      iconType: page.iconType || 'emoji',
      icon: page.icon || '📄',
      cover: page.cover || '',
      externalUrl: page.externalUrl || '',
      blocks: Array.isArray(page.blocks) ? page.blocks : [],
      updatedAt: page.updatedAt || new Date().toISOString(),
      updatedBy: CLIENT_ID
    };
  }

  function writePageNow(page) {
    if (!db || !workspaceKey || !page || !page.id) return Promise.resolve();
    setStatus('syncing');
    return pagesCol()
      .doc(page.id)
      .set(sanitizePageForCloud(page))
      .then(function () {
        setStatus('synced');
      })
      .catch(function (err) {
        handleFirestoreError(err);
      });
  }

  function handleFirestoreError(err) {
    var code = (err && err.code) || '';
    var msg = '클라우드 동기화 중 오류가 발생했습니다.';
    if (code === 'permission-denied') {
      msg = 'Firestore 보안 규칙 권한이 거부되었습니다. FIREBASE_SETUP.md의 보안 규칙을 적용해 주세요.';
    } else if (code === 'unavailable') {
      msg = '네트워크 연결이 불안정합니다. 연결 복구 시 자동으로 동기화됩니다.';
    } else if (err && err.message) {
      msg = err.message;
    }
    setStatus('error', msg);
  }

  function startPresence() {
    if (!db || !workspaceKey) return;
    var myRef = presenceCol().doc(CLIENT_ID);

    function ping() {
      myRef.set({ lastSeen: Date.now() }).catch(function () {
        // Presence is best-effort
      });
    }

    ping();
    presenceTimer = setInterval(ping, PRESENCE_INTERVAL_MS);

    unsubPresence = presenceCol().onSnapshot(
      function (snap) {
        var now = Date.now();
        var activeCount = 0;
        snap.forEach(function (doc) {
          var d = doc.data();
          if (d && typeof d.lastSeen === 'number' && (now - d.lastSeen) < PRESENCE_TTL_MS) {
            activeCount++;
          }
        });
        if (typeof callbacks.onPresenceChange === 'function') {
          callbacks.onPresenceChange(Math.max(1, activeCount));
        }
      },
      function () {
        // Ignore presence read errors if rules exclude presence
      }
    );

    global.addEventListener('beforeunload', cleanupPresenceOnUnload);
  }

  function cleanupPresenceOnUnload() {
    if (db && workspaceKey) {
      try {
        presenceCol().doc(CLIENT_ID).delete();
      } catch (e) {
        // Ignore
      }
    }
  }

  function connect(options) {
    disconnect();
    callbacks.onPagesSnapshot = options.onPagesSnapshot || null;
    callbacks.onStatusChange = options.onStatusChange || null;
    callbacks.onPresenceChange = options.onPresenceChange || null;
    workspaceKey = options.workspaceKey;

    if (!isConfigured()) {
      setStatus('local');
      return false;
    }

    if (typeof global.firebase === 'undefined' || !global.firebase.firestore) {
      setStatus('error', 'Firebase SDK를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.');
      return false;
    }

    try {
      setStatus('connecting');
      var app = global.firebase.apps.length
        ? global.firebase.app()
        : global.firebase.initializeApp(global.MGM_FIREBASE_CONFIG);
      db = app.firestore();

      seededOnce = false;
      unsubPages = pagesCol().onSnapshot(
        function (snapshot) {
          // Seed initial template if cloud workspace is completely empty
          if (snapshot.empty) {
            if (!seededOnce && options.initialWorkspace && options.initialWorkspace.pages) {
              seededOnce = true;
              replaceAllPages(options.initialWorkspace);
            }
            return;
          }

          var pagesMap = {};
          var remoteUpdatedPageIds = [];
          var isLocalOnly = snapshot.metadata && snapshot.metadata.hasPendingWrites;

          snapshot.forEach(function (doc) {
            var data = doc.data();
            if (!data) return;
            pagesMap[doc.id] = {
              id: data.id || doc.id,
              parentId: data.parentId || null,
              title: data.title || '',
              iconType: data.iconType || 'emoji',
              icon: data.icon || '📄',
              cover: data.cover || '',
              externalUrl: data.externalUrl || '',
              blocks: Array.isArray(data.blocks) ? data.blocks : [],
              updatedAt: data.updatedAt || new Date().toISOString()
            };
          });

          snapshot.docChanges().forEach(function (change) {
            var d = change.doc.data();
            if (d && d.updatedBy && d.updatedBy !== CLIENT_ID) {
              remoteUpdatedPageIds.push(change.doc.id);
            }
          });

          setStatus('synced');
          if (typeof callbacks.onPagesSnapshot === 'function') {
            callbacks.onPagesSnapshot({
              pages: pagesMap,
              isLocalOnly: !!isLocalOnly,
              remoteUpdatedPageIds: remoteUpdatedPageIds
            });
          }
        },
        function (err) {
          handleFirestoreError(err);
        }
      );

      startPresence();
      return true;
    } catch (err) {
      handleFirestoreError(err);
      return false;
    }
  }

  function disconnect() {
    Object.keys(saveTimers).forEach(function (k) {
      clearTimeout(saveTimers[k]);
    });
    saveTimers = {};

    if (presenceTimer) {
      clearInterval(presenceTimer);
      presenceTimer = null;
    }
    if (unsubPages) {
      unsubPages();
      unsubPages = null;
    }
    if (unsubPresence) {
      unsubPresence();
      unsubPresence = null;
    }
    cleanupPresenceOnUnload();
    global.removeEventListener('beforeunload', cleanupPresenceOnUnload);
    if (typeof callbacks.onPresenceChange === 'function') {
      callbacks.onPresenceChange(0);
    }
  }

  function savePage(page, immediate) {
    if (!db || !workspaceKey || !page || !page.id) return;
    if (saveTimers[page.id]) {
      clearTimeout(saveTimers[page.id]);
      delete saveTimers[page.id];
    }
    if (immediate) {
      writePageNow(page);
    } else {
      setStatus('syncing');
      saveTimers[page.id] = setTimeout(function () {
        delete saveTimers[page.id];
        writePageNow(page);
      }, DEBOUNCE_MS);
    }
  }

  function deletePageDoc(pageId) {
    if (!db || !workspaceKey || !pageId) return;
    if (saveTimers[pageId]) {
      clearTimeout(saveTimers[pageId]);
      delete saveTimers[pageId];
    }
    setStatus('syncing');
    pagesCol()
      .doc(pageId)
      .delete()
      .then(function () {
        setStatus('synced');
      })
      .catch(function (err) {
        handleFirestoreError(err);
      });
  }

  function replaceAllPages(workspace) {
    if (!db || !workspaceKey || !workspace || !workspace.pages) return Promise.resolve();
    setStatus('syncing');
    return pagesCol()
      .get()
      .then(function (snap) {
        var batch = db.batch();
        var nextIds = Object.keys(workspace.pages);

        // Delete pages that no longer exist
        snap.forEach(function (doc) {
          if (nextIds.indexOf(doc.id) === -1) {
            batch.delete(doc.ref);
          }
        });

        // Write all current pages
        nextIds.forEach(function (id) {
          batch.set(pagesCol().doc(id), sanitizePageForCloud(workspace.pages[id]));
        });

        return batch.commit();
      })
      .then(function () {
        setStatus('synced');
      })
      .catch(function (err) {
        handleFirestoreError(err);
      });
  }

  global.MGMRealtimeSync = {
    clientId: CLIENT_ID,
    isConfigured: isConfigured,
    connect: connect,
    disconnect: disconnect,
    savePage: savePage,
    deletePageDoc: deletePageDoc,
    replaceAllPages: replaceAllPages,
    getStatus: function () {
      return { status: currentStatus, error: lastErrorMessage, configured: isConfigured() };
    }
  };
})(window);
