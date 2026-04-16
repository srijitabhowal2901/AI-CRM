// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyArlBu9sy-a8Ba2_1q2Aevg1uVIfCBskHE",
    authDomain: "pharm-50ce4.firebaseapp.com",
    projectId: "pharm-50ce4",
    storageBucket: "pharm-50ce4.firebasestorage.app",
    messagingSenderId: "801428756453",
    appId: "1:801428756453:web:ff8c9f75e713efd96f010c",
    measurementId: "G-41T8ZGVNBE"
};
// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Global variables
let currentSection = 'dashboard';
let charts = {};

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    initializeNavigation();
    initializeAIAssistant();
    initializeCharts();
    loadDashboardData();
    setupRealTimeListeners();
});

// Navigation functionality
function initializeNavigation() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            
            document.querySelectorAll('main > section').forEach(section => section.classList.add('hidden'));
            document.getElementById(targetId).classList.remove('hidden');
            
            document.querySelectorAll('.nav-link').forEach(navLink => navLink.classList.remove('active', 'bg-indigo-50'));
            link.classList.add('active', 'bg-indigo-50');
            
            currentSection = targetId;
            loadSectionData(targetId);
        });
    });
}

function loadSectionData(section) {
    switch(section) {
        case 'dashboard': loadDashboardData(); break;
        case 'customers': loadCustomersData(); break;
        case 'deals': loadDealsData(); break;
        case 'tasks': loadTasksData(); break;
        case 'reports': loadReportsData(); break;
    }
}

function loadDashboardData() {
    db.collection('stats').doc('dashboard').get().then(doc => {
        if (doc.exists) {
            updateDashboardStats(doc.data());
        } else {
            updateDashboardStats({
                totalCustomers: 1234,
                activeDeals: 89,
                revenue: 456, // Fixed: Matches $456K display
                tasksDue: 23
            });
        }
    }).catch(error => console.error('Error loading dashboard:', error));
}

function updateDashboardStats(data) {
    animateValue('customersCount', 0, data.totalCustomers, 1000);
    animateValue('dealsCount', 0, data.activeDeals, 1000);
    animateValue('revenueCount', 0, data.revenue, 1000, true);
    animateValue('tasksCount', 0, data.tasksDue, 1000);
}

function animateValue(id, start, end, duration, isCurrency = false) {
    const element = document.getElementById(id);
    if (!element) return;
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
            current = end;
            clearInterval(timer);
        }
        
        if (isCurrency) {
            element.textContent = '$' + Math.floor(current).toLocaleString() + 'K';
        } else {
            element.textContent = Math.floor(current).toLocaleString();
        }
    }, 16);
}

function initializeCharts() {
    const salesCtx = document.getElementById('salesChart');
    if (salesCtx) {
        charts.sales = new Chart(salesCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{ label: 'Sales', data: [65, 78, 90, 81, 96, 105], borderColor: 'rgb(99, 102, 241)', backgroundColor: 'rgba(99, 102, 241, 0.1)', tension: 0.4, fill: true }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { callback: v => '$' + v + 'K' } } } }
        });
    }
    
    const dealCtx = document.getElementById('dealChart');
    if (dealCtx) {
        charts.deal = new Chart(dealCtx.getContext('2d'), {
            type: 'doughnut',
            data: { labels: ['Won', 'Lost', 'In Progress'], datasets: [{ data: [45, 20, 35], backgroundColor: ['rgb(34, 197, 94)', 'rgb(239, 68, 68)', 'rgb(251, 191, 36)'], borderWidth: 0 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
        });
    }
}

function loadCustomersData() {
    db.collection('customers').get().then(snapshot => {
        const tbody = document.getElementById('customersTableBody');
        tbody.innerHTML = '';
        snapshot.forEach(doc => {
            const customer = doc.data();
            customer.id = doc.id;
            tbody.appendChild(createCustomerRow(customer));
        });
        if (snapshot.empty) addSampleCustomers();
    }).catch(error => {
        console.error('Error loading customers:', error);
        addSampleCustomers();
    });
}

function createCustomerRow(customer) {
    const row = document.createElement('tr');
    row.className = 'hover:bg-gray-50 transition table-row-hover';
    row.innerHTML = `
        <td class="px-6 py-4 whitespace-nowrap">
            <div class="flex items-center">
                <img src="https://picsum.photos/seed/${customer.id || 'default'}/40/40.jpg" class="w-10 h-10 rounded-full mr-3">
                <div><p class="text-sm font-medium">${customer.name}</p><p class="text-xs text-gray-500">${customer.email}</p></div>
            </div>
        </td>
        <td class="px-6 py-4 whitespace-nowrap">${customer.company}</td>
        <td class="px-6 py-4 whitespace-nowrap"><span class="px-2 py-1 text-xs font-semibold rounded-full ${getStatusClass(customer.status)}">${customer.status}</span></td>
        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${formatDate(customer.lastContact)}</td>
        <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
            <button class="text-indigo-600 hover:text-indigo-900 mr-3" onclick="editCustomer('${customer.id}')">Edit</button>
            <button class="text-red-600 hover:text-red-900" onclick="deleteCustomer('${customer.id}')">Delete</button>
        </td>
    `;
    return row;
}

function getStatusClass(status) {
    switch(status?.toLowerCase()) {
        case 'active': return 'bg-green-100 text-green-800';
        case 'prospect': return 'bg-yellow-100 text-yellow-800';
        case 'inactive': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
}

function formatDate(timestamp) {
    if (!timestamp) return 'Never';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const diff = Date.now() - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return `${Math.floor(days / 7)} weeks ago`;
}

function addSampleCustomers() {
    const samples = [
        { name: 'John Smith', email: 'john.smith@email.com', company: 'TechCorp Inc.', status: 'Active', lastContact: firebase.firestore.Timestamp.fromDate(new Date(Date.now() - 2*24*60*60*1000)) },
        { name: 'Alice Johnson', email: 'alice.j@email.com', company: 'StartupXYZ', status: 'Prospect', lastContact: firebase.firestore.Timestamp.fromDate(new Date(Date.now() - 7*24*60*60*1000)) }
    ];
    samples.forEach(c => db.collection('customers').add(c));
    loadCustomersData();
}

function loadDealsData() {
    db.collection('deals').get().then(snapshot => {
        ['prospecting', 'qualified', 'proposal', 'closed'].forEach(stage => document.getElementById(`stage-${stage}`).innerHTML = '');
        snapshot.forEach(doc => {
            const deal = doc.data();
            deal.id = doc.id;
            if (deal.stage && document.getElementById(`stage-${deal.stage}`)) {
                document.getElementById(`stage-${deal.stage}`).appendChild(createDealCard(deal));
            }
        });
        if (snapshot.empty) addSampleDeals();
    }).catch(() => addSampleDeals());
}

function createDealCard(deal) {
    const card = document.createElement('div');
    card.className = 'bg-white rounded-lg p-3 shadow-sm hover:shadow-md transition cursor-pointer pipeline-card';
    card.innerHTML = `<p class="font-medium text-gray-800">${deal.name}</p><p class="text-sm text-gray-500">$${deal.value.toLocaleString()}</p><p class="text-xs text-gray-400 mt-1">${deal.customer}</p>`;
    card.onclick = () => viewDeal(deal.id);
    return card;
}

function addSampleDeals() {
    const samples = [
        { name: 'Enterprise Software Deal', value: 50000, customer: 'TechCorp Inc.', stage: 'prospecting' },
        { name: 'Cloud Migration', value: 75000, customer: 'StartupXYZ', stage: 'qualified' },
        { name: 'AI Implementation', value: 120000, customer: 'GlobalTech', stage: 'proposal' },
        { name: 'Security System', value: 25000, customer: 'SecureBank', stage: 'closed' }
    ];
    samples.forEach(d => db.collection('deals').add(d));
    loadDealsData();
}

function loadTasksData() {
    db.collection('tasks').get().then(snapshot => {
        const container = document.getElementById('tasksList');
        container.innerHTML = '';
        snapshot.forEach(doc => {
            const task = doc.data();
            task.id = doc.id;
            container.appendChild(createTaskElement(task));
        });
        if (snapshot.empty) addSampleTasks();
    }).catch(() => addSampleTasks());
}

function createTaskElement(task) {
    const div = document.createElement('div');
    div.className = 'flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition';
    div.innerHTML = `
        <div class="flex items-center space-x-4">
            <input type="checkbox" class="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500" ${task.completed ? 'checked' : ''} onchange="toggleTask('${task.id}', ${task.completed})">
            <div><p class="font-medium ${task.completed ? 'line-through text-gray-400' : ''}">${task.title}</p><p class="text-sm text-gray-500">Due: ${formatDate(task.dueDate)}</p></div>
        </div>
        <span class="px-3 py-1 text-xs font-semibold rounded-full ${getPriorityClass(task.priority)}">${task.priority}</span>
    `;
    return div;
}

function getPriorityClass(priority) {
    switch(priority?.toLowerCase()) {
        case 'high': return 'bg-red-100 text-red-800';
        case 'medium': return 'bg-yellow-100 text-yellow-800';
        case 'low': return 'bg-green-100 text-green-800';
        default: return 'bg-gray-100 text-gray-800';
    }
}

function addSampleTasks() {
    const samples = [
        { title: 'Follow up with TechCorp about proposal', dueDate: firebase.firestore.Timestamp.fromDate(new Date(Date.now() + 24*60*60*1000)), priority: 'High', completed: false },
        { title: 'Prepare quarterly sales report', dueDate: firebase.firestore.Timestamp.fromDate(new Date(Date.now() + 7*24*60*60*1000)), priority: 'Medium', completed: false }
    ];
    samples.forEach(t => db.collection('tasks').add(t));
    loadTasksData();
}

function loadReportsData() {
    if (!charts.acquisition) {
        charts.acquisition = new Chart(document.getElementById('acquisitionChart').getContext('2d'), {
            type: 'bar', data: { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], datasets: [{ label: 'New Customers', data: [12, 19, 15, 25, 22, 30], backgroundColor: 'rgba(99, 102, 241, 0.8)' }] },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
        });
    }
    if (!charts.revenue) {
        charts.revenue = new Chart(document.getElementById('revenueChart').getContext('2d'), {
            type: 'pie', data: { labels: ['Product A', 'Product B', 'Product C', 'Services'], datasets: [{ data: [30, 25, 20, 25], backgroundColor: ['rgba(99,102,241,0.8)','rgba(34,197,94,0.8)','rgba(251,191,36,0.8)','rgba(239,68,68,0.8)'] }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
        });
    }
}

// AI Assistant
function initializeAIAssistant() {
    const toggle = document.getElementById('chatToggle');
    const window = document.getElementById('chatWindow');
    const close = document.getElementById('closeChat');
    const input = document.getElementById('chatInput');
    const send = document.getElementById('sendMessage');

    toggle.addEventListener('click', () => {
        window.classList.toggle('hidden');
        if (!window.classList.contains('hidden')) input.focus();
    });
    close.addEventListener('click', () => window.classList.add('hidden'));
    send.addEventListener('click', handleSendMessage);
    input.addEventListener('keypress', e => { if (e.key === 'Enter') handleSendMessage(); });

    document.querySelectorAll('.suggestion-btn').forEach(btn => {
        btn.addEventListener('click', () => { input.value = btn.textContent; handleSendMessage(); });
    });
}

const aiResponses = {
    'top customers': 'Based on current data, your top 3 customers are:\n\n1. TechCorp Inc. - $125,000 total revenue\n2. GlobalTech - $98,000 total revenue\n3. StartupXYZ - $75,000 total revenue\n\nWould you like detailed insights on any of these?',
    'sales forecast': '📊 **Expected Revenue**: $580,000\n📈 **Growth Rate**: 18% YoY\n🎯 **Confidence Level**: 85%\n\nKey drivers: New product launch, seasonal demand, EU expansion.',
    'task priorities': '🔴 **High**: Follow up with TechCorp (Due tomorrow)\n🟡 **Medium**: Prepare Q3 report (Due in 2 days)\n🟢 **Low**: Organize team meeting (Next month)',
    'deal analysis': '💰 **Pipeline**: $1.2M | 📊 **Win Rate**: 32% | ⏱️ **Avg Cycle**: 45 days\n\nFocus on moving qualified deals to proposal stage.'
};

function handleSendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    if (!message) return;

    addMessage(message, true);
    input.value = '';
    showTypingIndicator();

    setTimeout(() => {
        removeTypingIndicator();
        addMessage(getAIResponse(message));
    }, 800 + Math.random() * 1200);
}

function addMessage(message, isUser = false) {
    const container = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = `flex items-start space-x-2 ${isUser ? 'justify-end' : ''}`;
    div.innerHTML = isUser ? `
        <div class="bg-indigo-600 text-white rounded-lg p-3 max-w-xs"><p class="text-sm">${message}</p></div>
        <div class="bg-gray-100 p-2 rounded-full"><i class="fas fa-user text-gray-600"></i></div>` : `
        <div class="bg-indigo-100 p-2 rounded-full"><i class="fas fa-robot text-indigo-600"></i></div>
        <div class="bg-gray-100 rounded-lg p-3 max-w-xs"><p class="text-sm whitespace-pre-line">${message}</p></div>`;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

function showTypingIndicator() {
    const container = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.id = 'typingIndicator';
    div.className = 'flex items-start space-x-2';
    div.innerHTML = `<div class="bg-indigo-100 p-2 rounded-full"><i class="fas fa-robot text-indigo-600"></i></div><div class="bg-gray-100 rounded-lg p-3"><div class="flex space-x-1"><div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div><div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay:0.1s"></div><div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay:0.2s"></div></div></div>`;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

function removeTypingIndicator() {
    document.getElementById('typingIndicator')?.remove();
}

function getAIResponse(msg) {
    const m = msg.toLowerCase();
    if (m.includes('top') && m.includes('customer')) return aiResponses['top customers'];
    if (m.includes('forecast') || m.includes('sales') || m.includes('revenue')) return aiResponses['sales forecast'];
    if (m.includes('task') || m.includes('priority')) return aiResponses['task priorities'];
    if (m.includes('deal') || m.includes('pipeline')) return aiResponses['deal analysis'];
    if (m.includes('hello') || m.includes('hi') || m.includes('hey')) return "Hello! I'm your AI CRM assistant. What would you like to know today?";
    if (m.includes('help')) return "Try: 'top customers', 'sales forecast', 'task priorities', or 'deal analysis'.";
    return "I understand you're asking about '" + msg + "'. Based on current trends: customer acquisition is up 12%, deal conversion improved to 32%. Would you like detailed analytics?";
}

// CRUD Operations
function toggleTask(id, completed) {
    db.collection('tasks').doc(id).update({ completed: !completed })
      .then(() => loadTasksData())
      .catch(err => console.error(err));
}

function editCustomer(id) { alert(`Edit ${id} - Coming Soon`); }
function deleteCustomer(id) {
    if (confirm('Delete customer?')) {
        db.collection('customers').doc(id).delete()
          .then(() => { loadCustomersData(); showNotification('Customer deleted', 'success'); })
          .catch(() => showNotification('Error deleting customer', 'error'));
    }
}
function viewDeal(id) { alert(`View ${id} - Coming Soon`); }

function showNotification(msg, type = 'info') {
    const div = document.createElement('div');
    div.className = `fixed top-20 right-6 px-6 py-3 rounded-lg shadow-lg z-50 text-white transition-transform transform translate-x-full`;
    div.style.backgroundColor = type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6';
    div.textContent = msg;
    document.body.appendChild(div);
    setTimeout(() => { div.style.transform = 'translateX(0)'; }, 100);
    setTimeout(() => { div.style.transform = 'translateX(100%)'; setTimeout(() => div.remove(), 300); }, 3000);
}

function setupRealTimeListeners() {
    ['customers', 'deals', 'tasks'].forEach(col => {
        db.collection(col).onSnapshot(() => {
            if (currentSection === col) loadSectionData(col);
        });
    });
}