let users = [];
let currentSort = 'name';

const usernameInput = document.getElementById('username-input');
const addUserBtn = document.getElementById('add-user-btn');
const userListContainer = document.getElementById('user-list');
const dashboardOverlay = document.getElementById('dashboard-overlay');

// Custom Dropdown Elements
const dropdownSelected = document.getElementById('dropdown-selected');
const dropdownOptions = document.getElementById('dropdown-options');

document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.local.get(['leetcodeUsers'], (res) => {
    if (res.leetcodeUsers) { users = res.leetcodeUsers; renderUserList(); }
  });
});

// Toggle dropdown menu display state
dropdownSelected.addEventListener('click', () => {
  dropdownOptions.classList.toggle('hidden-menu');
});

// Handle item selection inside custom dropdown layout
document.querySelectorAll('.dropdown-item-opt').forEach(item => {
  item.addEventListener('click', (e) => {
    currentSort = e.target.getAttribute('data-value');
    dropdownSelected.innerHTML = `${e.target.textContent} <span class="arrow">▼</span>`;
    dropdownOptions.classList.add('hidden-menu');
    renderUserList();
  });
});

// Close dropdown if user clicks outside of element boundary scope
document.addEventListener('click', (e) => {
  if (!document.getElementById('custom-dropdown').contains(e.target)) {
    dropdownOptions.classList.add('hidden-menu');
  }
});

addUserBtn.addEventListener('click', handleAddUser);
document.getElementById('close-dashboard').addEventListener('click', () => dashboardOverlay.classList.add('hidden'));

async function handleAddUser() {
  const username = usernameInput.value.trim();
  if (!username || users.some(u => u.username.toLowerCase() === username.toLowerCase())) return;

  addUserBtn.disabled = true;
  addUserBtn.textContent = '...';

  try {
    const [pRes, cRes] = await Promise.all([
      fetch(`https://leetcode-api-faisalshohag.vercel.app/${username}`),
      fetch(`https://leetcode-api-faisalshohag.vercel.app/${username}/contest`)
    ]);

    if (!pRes.ok) throw new Error();
    const pData = await pRes.json();
    const cData = cRes.ok ? await cRes.json() : null;

    // Explicitly parse values out of incoming response payload strings safely
    const parsedAcceptance = pData.acceptanceRate ? parseFloat(pData.acceptanceRate.toString().replace('%', '')) : 0;

    const newUser = {
      username,
      totalSolved: pData.totalSolved || 0,
      easySolved: pData.easySolved || 0,
      mediumSolved: pData.mediumSolved || 0,
      hardSolved: pData.hardSolved || 0,
      acceptanceRate: parsedAcceptance,
      ranking: pData.ranking || "N/A",
      contestRating: cData && cData.contestRating ? Math.round(cData.contestRating) : "Unrated",
      isPinned: false
    };

    users.push(newUser);
    chrome.storage.local.set({ leetcodeUsers: users });
    renderUserList();
    usernameInput.value = '';
  } catch (e) {
    alert('User not found');
  } finally {
    addUserBtn.disabled = false;
    addUserBtn.textContent = 'Add';
  }
}

function renderUserList() {
  userListContainer.innerHTML = '';

  let sorted = [...users].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return currentSort === 'name' ? a.username.localeCompare(b.username) : b.totalSolved - a.totalSolved;
  });

  sorted.forEach(u => {
    const div = document.createElement('div');
    div.className = 'glass-card user-item';
    div.innerHTML = `
      <div class="user-info" style="flex:1">
        <span class="username">${u.username}</span><br>
        <span class="solved-count">Solved: ${u.totalSolved}</span>
      </div>
      <div class="actions">
        <button class="pin-btn ${u.isPinned ? 'pinned' : ''}">★</button>
        <button class="delete-btn">&times;</button>
      </div>
    `;
    div.querySelector('.user-info').onclick = () => showDashboard(u);
    div.querySelector('.pin-btn').onclick = () => { u.isPinned = !u.isPinned; save(); };
    div.querySelector('.delete-btn').onclick = () => { users = users.filter(usr => usr.username !== u.username); save(); };
    userListContainer.appendChild(div);
  });
}

function save() { chrome.storage.local.set({ leetcodeUsers: users }); renderUserList(); }

function showDashboard(u) {
  document.getElementById('dash-username').textContent = u.username;
  document.getElementById('dash-rank').textContent = `Ranking: ${typeof u.ranking === 'number' ? u.ranking.toLocaleString() : u.ranking}`;
  document.getElementById('dash-contest').textContent = `Contest Rating: ${u.contestRating}`;
  document.getElementById('dash-total').textContent = u.totalSolved;
  document.getElementById('dash-easy').textContent = u.easySolved;
  document.getElementById('dash-medium').textContent = u.mediumSolved;
  document.getElementById('dash-hard').textContent = u.hardSolved;
  document.getElementById('dash-acceptance-val').textContent = u.acceptanceRate + '%';
  document.getElementById('dash-acceptance-bar').style.width = u.acceptanceRate + '%';
  dashboardOverlay.classList.remove('hidden');
}