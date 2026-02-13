// Content script for Google Docs Table Formatter
// This script runs on Google Docs pages and enables table formatting features

// Only run on Google Docs document pages
if (window.location.href.includes('docs.google.com/document')) {
  
  // Wait for page to fully load
  let pageLoaded = false;
  let extensionReady = false;
  
  // Initialize extension when page is ready
  function initializeExtension() {
    if (pageLoaded && !extensionReady) {
      extensionReady = true;
      console.log('Table Formatter extension ready on Google Doc');
      
      // Add keyboard shortcut listener
      addKeyboardShortcut();
      
      // Add visual indicator that extension is active
      addExtensionIndicator();
      
      // Listen for messages from popup
      chrome.runtime.onMessage.addListener(handleMessage);
    }
  }
  
  // Add keyboard shortcut (Ctrl+Shift+T for Table formatting)
  function addKeyboardShortcut() {
    document.addEventListener('keydown', (event) => {
      // Ctrl+Shift+T (uses physical Ctrl key on both Windows and Mac)
      if (event.ctrlKey && event.shiftKey && event.key === 'T') {
        event.preventDefault();
        event.stopPropagation();
        
        showQuickFormatDialog();
      }
    });
  }
  
  // Add visual indicator in the top-right corner
  function addExtensionIndicator() {
    // Check if indicator already exists
    if (document.getElementById('table-formatter-indicator')) {
      return;
    }
    
    const indicator = document.createElement('div');
    indicator.id = 'table-formatter-indicator';
    indicator.innerHTML = '🚀';
    indicator.title = 'Table Formatter Active (Ctrl+Shift+T)';
    indicator.style.cssText = `
      position: fixed;
      top: 150px;
      right: 20px;
      background: #1a73e8;
      color: white;
      padding: 8px;
      border-radius: 50%;
      font-size: 16px;
      cursor: pointer;
      z-index: 10000;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      transition: all 0.2s;
      opacity: 0.7;
    `;
    
    // Hover effects
    indicator.addEventListener('mouseenter', () => {
      indicator.style.opacity = '1';
      indicator.style.transform = 'scale(1.1)';
    });
    
    indicator.addEventListener('mouseleave', () => {
      indicator.style.opacity = '0.7';
      indicator.style.transform = 'scale(1)';
    });
    
    // Click to directly run formatting
    indicator.addEventListener('click', startFormatProcess);
    
    document.body.appendChild(indicator);
  }
  
  // Show quick format dialog
  function showQuickFormatDialog() {
    // Check if dialog already exists
    if (document.getElementById('table-formatter-dialog')) {
      return;
    }
    
    const dialog = document.createElement('div');
    dialog.id = 'table-formatter-dialog';
    dialog.innerHTML = `
      <div style="
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 24px;
        border-radius: 8px;
        box-shadow: 0 4px 24px rgba(0,0,0,0.15);
        z-index: 10001;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        min-width: 320px;
      ">
        <h3 style="margin: 0 0 16px 0; color: #1a73e8; font-size: 18px;">🚀 Table Formatter</h3>
        <p style="margin: 0 0 16px 0; color: #5f6368; font-size: 14px;">
          Format all tables in this document with professional styling
        </p>
        <div style="display: flex; gap: 12px;">
          <button id="format-now-btn" style="
            flex: 1;
            padding: 10px 16px;
            background: #1a73e8;
            color: white;
            border: none;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
          ">Format Now</button>
          <button id="cancel-btn" style="
            flex: 1;
            padding: 10px 16px;
            background: #f8f9fa;
            color: #3c4043;
            border: 1px solid #dadce0;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
          ">Cancel</button>
        </div>
      </div>
      <div style="
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.4);
        z-index: 10000;
      "></div>
    `;
    
    // Add event listeners
    const formatBtn = dialog.querySelector('#format-now-btn');
    const cancelBtn = dialog.querySelector('#cancel-btn');
    const overlay = dialog.querySelector('div:last-child');
    
    formatBtn.addEventListener('click', () => {
      startFormatProcess();
      closeDialog();
    });
    
    cancelBtn.addEventListener('click', closeDialog);
    overlay.addEventListener('click', closeDialog);
    
    function closeDialog() {
      dialog.remove();
    }
    
    document.body.appendChild(dialog);
  }
  
  // Start the formatting process
  function startFormatProcess() {
    // Check if extension context is still valid
    if (!chrome.runtime?.id) {
      showNotification(
        'Extension Reloaded ⚠️',
        'Please refresh this page to use the updated extension.',
        'warning',
        8000
      );
      return;
    }
    
    // Show immediate feedback
    showNotification(
      'Formatting Tables... ⚡',
      'Processing your tables with professional styling...',
      'info',
      2000
    );
    
    // Send message to background script to trigger direct execution
    try {
      chrome.runtime.sendMessage({
        action: 'formatTablesFromContent'
      }, (response) => {
        // Check for runtime errors (extension context invalidated)
        if (chrome.runtime.lastError) {
          console.log('Extension context invalidated:', chrome.runtime.lastError.message);
          showNotification(
            'Extension Reloaded ⚠️',
            'Please refresh this page to use the updated extension.',
            'warning',
            8000
          );
          return;
        }
        
        if (response && response.success) {
          showNotification(
            'Tables Formatted! ✅',
            `Successfully formatted ${response.tablesFormatted} table(s) with professional styling.`,
            'success',
            5000
          );
        } else {
          showNotification(
            'Formatting Failed ❌',
            response?.message || 'Please try using the extension popup instead.',
            'error',
            8000
          );
        }
      });
    } catch (error) {
      console.log('Extension messaging error:', error);
      showNotification(
        'Extension Error ⚠️',
        'Please refresh this page and try again.',
        'warning',
        8000
      );
    }
  }
  
  // Show notification
  function showNotification(title, message, type = 'info', duration = 5000) {
    const notification = document.createElement('div');
    
    // Set background color based on type
    let backgroundColor;
    switch (type) {
      case 'success':
        backgroundColor = '#137333';
        break;
      case 'error':
        backgroundColor = '#d93025';
        break;
      case 'warning':
        backgroundColor = '#f57c00';
        break;
      default:
        backgroundColor = '#1a73e8';
    }
    
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${backgroundColor};
      color: white;
      padding: 16px 20px;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      z-index: 10002;
      max-width: 400px;
      animation: slideIn 0.3s ease-out;
    `;
    
    notification.innerHTML = `
      <div style="font-weight: 600; margin-bottom: 4px;">${title}</div>
      <div>${message}</div>
    `;
    
    // Add slide-in animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(notification);
    
    // Auto-remove after duration
    setTimeout(() => {
      notification.style.animation = 'slideIn 0.3s ease-out reverse';
      setTimeout(() => notification.remove(), 300);
    }, duration);
  }
  
  // Handle messages from popup or background script
  function handleMessage(request, sender, sendResponse) {
    switch (request.action) {
      case 'formatTables':
        startFormatProcess();
        sendResponse({ success: true });
        break;
      case 'getDocumentInfo':
        sendResponse({
          url: window.location.href,
          title: document.title,
          hasExtension: true
        });
        break;
    }
  }
  

  
  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      pageLoaded = true;
      initializeExtension();
    });
  } else {
    pageLoaded = true;
    initializeExtension();
  }
  
  // Also wait for the Google Docs interface to load
  const checkGoogleDocsReady = () => {
    // Check if the Google Docs editor is loaded
    if (document.querySelector('[role="textbox"]') || document.querySelector('.kix-page')) {
      setTimeout(initializeExtension, 1000); // Small delay to ensure everything is ready
    } else {
      setTimeout(checkGoogleDocsReady, 500);
    }
  };
  
  checkGoogleDocsReady();
} 