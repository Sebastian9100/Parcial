function getWorkspaceId() {
    return localStorage.getItem('workspaceId');
}

async function loadWorkspace() {
    const workspaceId = getWorkspaceId();
    const lblWorkspace = document.getElementById('current-workspace-name');
    
    if (workspaceId) {
        const storedName = localStorage.getItem('workspaceName');
        if (storedName && storedName !== 'undefined') {
            lblWorkspace.textContent = storedName;
            return;
        }
    }

    // Fallback if no specific workspace name is stored
    lblWorkspace.textContent = 'Principal';
}
