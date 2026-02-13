// Enhanced Table Formatter Extension with Direct Google Apps Script Execution
// This version uses Google APIs to directly execute formatting without manual steps

// Configuration
const CONFIG = {
  SCOPES: [
    'https://www.googleapis.com/auth/script.projects',
    'https://www.googleapis.com/auth/script.deployments', 
    'https://www.googleapis.com/auth/documents',
    'https://www.googleapis.com/auth/drive.readonly'
  ],
  // Set this to your Apps Script project's Script ID (found in Apps Script > Project Settings > IDs > Script ID)
  // Note: The OAuth Client ID is configured in manifest.json under oauth2.client_id
  MANUAL_SCRIPT_PROJECT_ID: '1wBqeiEEmGGtpf8LMTQHIcNFgPA58jLQmHWZwx4f_1A4sdZt8eldAYfR5'
};



// Application State
let authToken = null;
let scriptProjectId = null;
let isAuthorized = false;

// DOM Elements
let elements = {};

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
  // Get DOM elements
  elements = {
    authStatus: document.getElementById('authStatus'),
    authText: document.getElementById('authText'),
    authorizeBtn: document.getElementById('authorizeBtn'),
    formatTablesBtn: document.getElementById('formatTables'),
    statusText: document.getElementById('statusText')
  };

  // Check existing authorization
  await checkAuthStatus();
  
  // Set up event listeners
  setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
  elements.authorizeBtn?.addEventListener('click', handleAuthorization);
  elements.formatTablesBtn?.addEventListener('click', handleDirectFormatting);
  
  // Additional event listeners for elements that were moved from inline HTML
  const logoutBtn = document.getElementById('logoutBtn');
  const refreshAuthBtn = document.getElementById('refreshAuth');
  const resetExtensionBtn = document.getElementById('resetExtension');
  const toggleAdvancedBtn = document.getElementById('toggleAdvanced');
  
  logoutBtn?.addEventListener('click', handleLogout);
  refreshAuthBtn?.addEventListener('click', handleRefreshAuth);
  resetExtensionBtn?.addEventListener('click', handleResetExtension);
  toggleAdvancedBtn?.addEventListener('click', toggleAdvanced);
}

// Authentication Functions
async function checkAuthStatus() {
  try {
    // Check if we have a stored token
    const result = await chrome.storage.local.get(['authToken', 'scriptProjectId']);
    
    if (result.authToken) {
      authToken = result.authToken;
      scriptProjectId = result.scriptProjectId;
      
      // Verify token is still valid
      const isValid = await verifyToken(authToken);
      if (isValid) {
        setAuthenticatedState(true);
        return;
      }
    }
    
    setAuthenticatedState(false);
  } catch (error) {
    console.error('Error checking auth status:', error);
    setAuthenticatedState(false);
  }
}

async function verifyToken(token) {
  try {
    const response = await fetch('https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=' + token);
    return response.ok;
  } catch (error) {
    return false;
  }
}

function setAuthenticatedState(authenticated) {
  isAuthorized = authenticated;
  
  if (authenticated) {
    elements.authText.textContent = 'Authorized ✓';
    elements.authStatus.className = 'auth-status authorized';
    elements.authorizeBtn.style.display = 'none';
    elements.formatTablesBtn.disabled = false;
    elements.statusText.textContent = 'Ready to format tables directly!';
  } else {
    elements.authText.textContent = 'Authorization Required';
    elements.authStatus.className = 'auth-status unauthorized';
    elements.authorizeBtn.style.display = 'block';
    elements.formatTablesBtn.disabled = true;
    elements.statusText.textContent = 'Authorize extension to enable direct formatting';
  }
}

// OAuth Authorization Flow
async function handleAuthorization() {
  try {
    showStatus('Requesting authorization...', 'info');
    
    // Check if chrome.identity is available
    if (!chrome.identity || !chrome.identity.getAuthToken) {
      throw new Error('Chrome identity API not available. Please check extension permissions.');
    }
    
    // Request auth token using Chrome identity API
    const token = await new Promise((resolve, reject) => {
      chrome.identity.getAuthToken({ 
        interactive: true,
        scopes: CONFIG.SCOPES
      }, (token) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message || 'Authorization failed'));
        } else if (!token) {
          reject(new Error('No authorization token received'));
        } else {
          resolve(token);
        }
      });
    });
    
    authToken = token;
    
    // Store token for future use
    await chrome.storage.local.set({ authToken: token });
    
    // Check if we have a manual script project ID configured
    if (CONFIG.MANUAL_SCRIPT_PROJECT_ID) {
      scriptProjectId = CONFIG.MANUAL_SCRIPT_PROJECT_ID;
      await chrome.storage.local.set({ scriptProjectId });
      showStatus('Authorization successful! Using configured Apps Script project.', 'success');
    } else {
      // Try to set up the Apps Script project automatically
      try {
        await setupScriptProject();
        showStatus('Authorization successful! Direct formatting enabled.', 'success');
      } catch (scriptError) {
        console.warn('Script project setup failed, but authorization succeeded:', scriptError);
        showStatus('Authorization successful! Configure manual project ID for direct execution.', 'warning');
      }
    }
    
    setAuthenticatedState(true);
    
  } catch (error) {
    console.error('Authorization failed:', error);
    showStatus('Authorization failed: ' + error.message, 'error');
  }
}

// Apps Script Project Management
async function setupScriptProject() {
  try {
    showStatus('Setting up formatter script...', 'info');
    
    // Check if we already have a project
    if (scriptProjectId) {
      const exists = await checkProjectExists(scriptProjectId);
      if (exists) {
        return scriptProjectId;
      }
    }
    
    // Create new Apps Script project
    const response = await fetch('https://script.googleapis.com/v1/projects', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title: 'Table Formatter Extension'
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Apps Script API Error:', response.status, errorText);
      throw new Error(`Failed to create Apps Script project (${response.status}): ${errorText}`);
    }
    
    const project = await response.json();
    console.log('Created project response:', project);
    
    // Validate the response structure
    if (!project || typeof project !== 'object') {
      throw new Error('Invalid project response from API');
    }
    
    // Extract the script ID correctly
    scriptProjectId = project.scriptId;
    console.log('Script Project ID:', scriptProjectId);
    console.log('Full project object:', project);
    
    if (!scriptProjectId) {
      throw new Error('No script ID returned from project creation');
    }
    
    // Validate the script ID format
    if (typeof scriptProjectId !== 'string' || scriptProjectId.length < 10) {
      throw new Error(`Invalid script ID format: ${scriptProjectId}`);
    }
    
    // Store project ID immediately
    await chrome.storage.local.set({ scriptProjectId });
    
    // Add the script content to the project
    try {
      await updateProjectContent(scriptProjectId);
      showStatus('Script content added to project...', 'info');
    } catch (updateError) {
      console.warn('Failed to update project content:', updateError);
      throw new Error('Failed to add script content to project');
    }
    
    // For now, skip automatic deployment due to API complexity
    // We'll try deployment only when execution is attempted
    showStatus('Script project created successfully! Try direct execution to deploy automatically.', 'success');
    
    return scriptProjectId;
    
  } catch (error) {
    console.error('Failed to setup script project:', error);
    
    // Provide helpful error message based on common issues
    let helpfulMessage = 'Failed to create Apps Script project. ';
    
    if (error.message.includes('403')) {
      helpfulMessage += 'Please enable the Google Apps Script API in Google Cloud Console.';
    } else if (error.message.includes('401')) {
      helpfulMessage += 'Authorization issue. Please try logging out and re-authorizing.';
    } else if (error.message.includes('429')) {
      helpfulMessage += 'API quota exceeded. Please try again later.';
    } else {
      helpfulMessage += 'Please check your Google Cloud Console configuration.';
    }
    
    throw new Error(helpfulMessage);
  }
}

async function checkProjectExists(projectId) {
  try {
    const response = await fetch(`https://script.googleapis.com/v1/projects/${projectId}`, {
      headers: {
        'Authorization': 'Bearer ' + authToken
      }
    });
    return response.ok;
  } catch (error) {
    return false;
  }
}

async function updateProjectContent(projectId) {
  try {
    console.log('Updating project content for:', projectId);
    
    const response = await fetch(`https://script.googleapis.com/v1/projects/${projectId}/content`, {
      method: 'PUT',
      headers: {
        'Authorization': 'Bearer ' + authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        files: [
          {
            name: 'Code',
            type: 'SERVER_JS',
            source: 'function formatAllTables(documentId) { /* Enhanced script deployed separately */ }'
          },
          {
            name: 'appsscript',
            type: 'JSON',
            source: JSON.stringify({
              "timeZone": "America/New_York",
              "dependencies": {},
              "exceptionLogging": "STACKDRIVER",
              "runtimeVersion": "V8"
            })
          }
        ]
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Content update failed:', response.status, errorText);
      throw new Error(`Failed to update project content (${response.status}): ${errorText}`);
    }
    
    const result = await response.json();
    console.log('Project content updated successfully:', result);
    return result;
    
  } catch (error) {
    console.error('Failed to update project content:', error);
    throw error;
  }
}

async function deployScript(projectId) {
  try {
    console.log('Deploying script with project ID:', projectId);
    console.log('Project ID type:', typeof projectId);
    console.log('Project ID length:', projectId?.length);
    
    if (!projectId || typeof projectId !== 'string') {
      throw new Error(`Invalid project ID for deployment: ${projectId}`);
    }
    
    showStatus('Creating script version...', 'info');
    
    // Step 1: Create a version first
    const versionResponse = await fetch(`https://script.googleapis.com/v1/projects/${projectId}/versions`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        description: 'Version for table formatter deployment'
      })
    });
    
    if (!versionResponse.ok) {
      const versionError = await versionResponse.text();
      console.error('Version creation failed:', versionResponse.status, versionError);
      throw new Error(`Failed to create version: ${versionError}`);
    }
    
    const version = await versionResponse.json();
    console.log('Version created:', version);
    
    showStatus('Deploying script for execution...', 'info');
    
    // Step 2: Create deployment with the version number
    const deployResponse = await fetch(`https://script.googleapis.com/v1/projects/${projectId}/deployments`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        versionNumber: version.versionNumber,
        description: 'Table formatter deployment'
      })
    });
    
    if (!deployResponse.ok) {
      const deployError = await deployResponse.text();
      console.error('Deployment failed:', deployResponse.status, deployError);
      
      // Parse the error to see if it's a known issue
      let errorObj;
      try {
        errorObj = JSON.parse(deployError);
      } catch (e) {
        errorObj = { error: { message: deployError } };
      }
      
      throw new Error(`Deployment failed: ${errorObj.error?.message || deployError}`);
    }
    
    const deployment = await deployResponse.json();
    console.log('Script deployed successfully:', deployment);
    
    return deployment;
    
  } catch (error) {
    console.error('Script deployment failed:', error);
    throw error;
  }
}

// Direct Table Formatting
async function handleDirectFormatting() {
  try {
    if (!isAuthorized) {
      showStatus('Please authorize the extension first', 'error');
      return;
    }
    
    showStatus('Checking script deployment...', 'info');
    
    // Check if script exists and is accessible
    const scriptExists = await checkScriptAccess();
    if (!scriptExists) {
      showStatus('Script not accessible. Please check deployment and permissions.', 'error');
      return;
    }
    
    showStatus('Formatting tables...', 'info');
    
    // Get current document ID
    const docId = await getCurrentDocumentId();
    if (!docId) {
      showStatus('Please open a Google Doc first', 'error');
      return;
    }
    
    // Execute the formatter script
    const result = await executeFormatterScript(docId);
    
    if (result.success) {
      showStatus(`Success! Formatted ${result.tablesFormatted} table(s)`, 'success');
    } else {
      showStatus(result.message || 'Formatting failed', 'error');
    }
    
  } catch (error) {
    console.error('Formatting error:', error);
    showStatus('Formatting failed: ' + error.message, 'error');
  }
}

async function checkScriptAccess() {
  try {
    console.log('Checking script access for project:', scriptProjectId);
    
    const response = await fetch(`https://script.googleapis.com/v1/projects/${scriptProjectId}`, {
      headers: {
        'Authorization': 'Bearer ' + authToken
      }
    });
    
    console.log('Script access check response:', response.status);
    
    if (response.ok) {
      const project = await response.json();
      console.log('Script project details:', project);
      return true;
    } else {
      const errorText = await response.text();
      console.error('Script access check failed:', response.status, errorText);
      return false;
    }
    
  } catch (error) {
    console.error('Script access check error:', error);
    return false;
  }
}

async function getCurrentDocumentId() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (tab.url && tab.url.includes('docs.google.com/document')) {
        const match = tab.url.match(/\/document\/d\/([a-zA-Z0-9-_]+)/);
        resolve(match ? match[1] : null);
      } else {
        resolve(null);
      }
    });
  });
}

async function executeFormatterScript(documentId, isRetry = false) {
  try {
    console.log('Executing script with:');
    console.log('- Script Project ID:', scriptProjectId);
    console.log('- Manual Project ID from CONFIG:', CONFIG.MANUAL_SCRIPT_PROJECT_ID);
    console.log('- Using manual project:', !!CONFIG.MANUAL_SCRIPT_PROJECT_ID);
    console.log('- Document ID:', documentId);
    console.log('- Auth Token (first 20 chars):', authToken?.substring(0, 20) + '...');
    
    // Always use the script project ID for Execution API calls
    const executionId = scriptProjectId;
    const executionUrl = `https://script.googleapis.com/v1/scripts/${executionId}:run`;
    
    console.log('Using execution ID:', executionId);
    console.log('Full execution URL:', executionUrl);
    console.log('Execution ID length:', executionId?.length);
    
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
      
      let errorMessage = `API request failed: ${response.status}`;
      if (response.status === 404 && !isRetry) {
        // Check if we're using a manual project - if so, don't try to deploy
        if (CONFIG.MANUAL_SCRIPT_PROJECT_ID) {
          errorMessage = 'Script not found. Please ensure your Apps Script project is properly deployed with "Execute as: Me" and "Who has access: Anyone".';
        } else {
          // Only try deployment for auto-created projects
          try {
            console.log('Script not found, attempting deployment...');
            
            // Add a small delay to ensure project is ready
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            await deployScript(scriptProjectId);
            
            // Retry the execution after deployment
            showStatus('Script deployed, retrying execution...', 'info');
            return await executeFormatterScript(documentId, true);
          } catch (deployError) {
            console.error('Deployment retry failed:', deployError);
            errorMessage = 'Script execution failed. Please reset the extension and try again.';
          }
        }
      } else if (response.status === 403) {
        errorMessage = 'Permission denied. Check your Google Cloud Console settings.';
      }
      
      throw new Error(errorMessage);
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



// Status Management
function showStatus(message, type = 'info') {
  if (elements.statusText) {
    elements.statusText.textContent = message;
    elements.statusText.className = `status ${type}`;
    
    if (type !== 'error' && type !== 'warning') {
      setTimeout(() => {
        elements.statusText.textContent = isAuthorized ? 
          'Ready to format tables directly!' : 
          'Authorize extension to enable direct formatting';
        elements.statusText.className = 'status';
      }, 5000);
    } else if (type === 'warning') {
      setTimeout(() => {
        elements.statusText.textContent = 'Ready to format tables directly!';
        elements.statusText.className = 'status';
      }, 8000);
    }
  }
}

// Logout/Reset functionality
async function handleLogout() {
  try {
    // Clear stored data
    await chrome.storage.local.clear();
    
    // Revoke token
    if (authToken) {
      await fetch(`https://accounts.google.com/o/oauth2/revoke?token=${authToken}`);
    }
    
    // Reset state
    authToken = null;
    scriptProjectId = null;
    setAuthenticatedState(false);
    
    showStatus('Logged out successfully', 'success');
    
  } catch (error) {
    console.error('Logout error:', error);
    showStatus('Logout failed: ' + error.message, 'error');
  }
}

// Additional UI Functions (moved from inline HTML)
function toggleAdvanced() {
  const content = document.getElementById('advancedContent');
  const button = document.querySelector('.toggle-advanced');
  
  if (content.classList.contains('open')) {
    content.classList.remove('open');
    button.textContent = '⚙️ Advanced Options';
  } else {
    content.classList.add('open');
    button.textContent = '⚙️ Hide Advanced Options';
  }
}

async function handleRefreshAuth() {
  try {
    await chrome.storage.local.remove(['authToken']);
    window.location.reload();
  } catch (error) {
    console.error('Refresh auth error:', error);
  }
}

async function handleResetExtension() {
  try {
    await chrome.storage.local.clear();
    window.location.reload();
  } catch (error) {
    console.error('Reset extension error:', error);
  }
}

