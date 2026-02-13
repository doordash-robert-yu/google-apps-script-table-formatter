// Background service worker for the Table Formatter extension

// Install event - set up extension
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Table Formatter extension installed');
  
  // Create context menu for Google Docs (with error handling)
  try {
    if (chrome.contextMenus) {
      chrome.contextMenus.create({
        id: 'formatTables',
        title: 'Format Tables with Professional Styling',
        documentUrlPatterns: ['https://docs.google.com/document/*']
      });
    }
  } catch (error) {
    console.error('Error creating context menu:', error);
  }
});

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'formatTablesFromContent') {
    handleDirectFormatting(sender.tab)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, message: error.message }));
    return true; // Will respond asynchronously
  }
});

// Handle context menu clicks (with availability check)
if (chrome.contextMenus && chrome.contextMenus.onClicked) {
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'formatTables') {
      // Use direct formatting method
      handleDirectFormatting(tab)
        .then(result => {
          if (chrome.notifications) {
            chrome.notifications.create({
              type: 'basic',
              title: 'Tables Formatted! ✅',
              message: `Successfully formatted ${result.tablesFormatted} table(s)`
            });
          }
        })
        .catch(error => {
          if (chrome.notifications) {
            chrome.notifications.create({
              type: 'basic',
              title: 'Formatting Failed',
              message: error.message
            });
          }
        });
    }
  });
}

// Handle extension icon click (with availability check)
if (chrome.action && chrome.action.onClicked) {
  chrome.action.onClicked.addListener((tab) => {
    // Check if we're on a Google Doc
    if (tab.url && tab.url.includes('docs.google.com/document')) {
      // Extension popup will handle this
      return;
    } else {
      // If not on a Google Doc, show notification
              try {
          if (chrome.notifications) {
            chrome.notifications.create({
              type: 'basic',
              title: 'Table Formatter',
              message: 'Please open a Google Doc to format tables'
            });
          }
        } catch (error) {
          console.error('Error showing notification:', error);
        }
    }
  });
}

// Handle direct formatting from content script
async function handleDirectFormatting(tab) {
  try {
    // Check if we're on a Google Doc
    if (!tab.url || !tab.url.includes('docs.google.com/document')) {
      throw new Error('Please open a Google Doc to format tables');
    }
    
    // Get document ID from URL
    const match = tab.url.match(/\/document\/d\/([a-zA-Z0-9-_]+)/);
    if (!match) {
      throw new Error('Could not extract document ID from URL');
    }
    const documentId = match[1];
    
    // Get auth token and script project ID from storage
    const result = await chrome.storage.local.get(['authToken', 'scriptProjectId']);
    if (!result.authToken) {
      throw new Error('Authorization required. Please use the extension popup to authorize first.');
    }

    // Execute the formatter script
    const formatResult = await executeFormatterScript(documentId, result.authToken, result.scriptProjectId);
    return formatResult;
    
  } catch (error) {
    console.error('Direct formatting error:', error);
    throw error;
  }
}

// Execute formatter script via Apps Script API
async function executeFormatterScript(documentId, authToken, storedScriptProjectId) {
  try {
    // Configuration - must match the MANUAL_SCRIPT_PROJECT_ID in enhanced-popup.js
    const CONFIG = {
      MANUAL_SCRIPT_PROJECT_ID: '1wBqeiEEmGGtpf8LMTQHIcNFgPA58jLQmHWZwx4f_1A4sdZt8eldAYfR5'
    };
    
    // Prefer the script ID saved by the popup; fallback to manual script ID
    const executionId = storedScriptProjectId || CONFIG.MANUAL_SCRIPT_PROJECT_ID;
    if (!executionId) {
      throw new Error('Missing Script ID. Please open the popup and authorize to configure the script.');
    }

    const executionUrl = `https://script.googleapis.com/v1/scripts/${executionId}:run`;
    
    const response = await fetch(executionUrl, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        function: 'formatAllTables',
        parameters: [documentId],
        devMode: true
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Script execution API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authorization expired. Please re-authorize in the extension popup.');
      } else if (response.status === 403) {
        throw new Error('Permission denied. Please check your Google Cloud Console settings.');
      } else if (response.status === 404) {
        throw new Error('Script not found. Please verify the Script ID in the popup (authorization step).');
      } else {
        throw new Error(`API request failed: ${response.status}`);
      }
    }
    
    const result = await response.json();
    
    if (result.error) {
      console.error('Script execution error:', result.error);
      throw new Error(result.error.message || 'Script execution failed');
    }
    
    return result.response.result;
    
  } catch (error) {
    console.error('Script execution failed:', error);
    throw error;
  }
}


 