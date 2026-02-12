// ============================================
// Data Management
// ============================================

class TodoApp {
    constructor() {
        this.todos = [];
        this.completions = {};
        this.currentMonth = new Date();
        this.init();
    }

    init() {
        this.loadData();
        this.initElements();
        this.attachEventListeners();
        this.updateCurrentDate();
        this.renderTodayTab();
        this.renderManageTab();
    }

    // ============================================
    // DOM Elements
    // ============================================
    initElements() {
        // Tab elements
        this.todayTab = document.getElementById('todayTab');
        this.manageTab = document.getElementById('manageTab');
        this.todayContent = document.getElementById('todayContent');
        this.manageContent = document.getElementById('manageContent');

        // Today tab elements
        this.checklistContainer = document.getElementById('checklistContainer');
        this.completedCount = document.getElementById('completedCount');
        this.totalCount = document.getElementById('totalCount');
        this.heatmapContainer = document.getElementById('heatmapContainer');
        this.currentMonth = document.getElementById('currentMonth');
        this.prevMonth = document.getElementById('prevMonth');
        this.nextMonth = document.getElementById('nextMonth');

        // Manage tab elements
        this.addTodoForm = document.getElementById('addTodoForm');
        this.todoTitle = document.getElementById('todoTitle');
        this.todoDescription = document.getElementById('todoDescription');
        this.todoListContainer = document.getElementById('todoListContainer');
        this.todoCountBadge = document.getElementById('todoCountBadge');

        // Toast element
        this.toast = document.getElementById('toast');
    }

    // ============================================
    // Event Listeners
    // ============================================
    attachEventListeners() {
        // Tab switching
        this.todayTab.addEventListener('click', () => this.switchTab('today'));
        this.manageTab.addEventListener('click', () => this.switchTab('manage'));

        // Add todo form
        this.addTodoForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTodo();
        });

        // Month navigation
        this.prevMonth.addEventListener('click', () => this.changeMonth(-1));
        this.nextMonth.addEventListener('click', () => this.changeMonth(1));
    }

    // ============================================
    // Tab Switching
    // ============================================
    switchTab(tab) {
        if (tab === 'today') {
            this.todayTab.classList.add('active');
            this.manageTab.classList.remove('active');
            this.todayContent.classList.add('active');
            this.manageContent.classList.remove('active');
        } else {
            this.manageTab.classList.add('active');
            this.todayTab.classList.remove('active');
            this.manageContent.classList.add('active');
            this.todayContent.classList.remove('active');
        }
    }

    // ============================================
    // Data Persistence
    // ============================================
    loadData() {
        const savedData = localStorage.getItem('todoAppData');
        if (savedData) {
            const data = JSON.parse(savedData);
            this.todos = data.todos || [];
            this.completions = data.completions || {};
        }
    }

    saveData() {
        const data = {
            todos: this.todos,
            completions: this.completions
        };
        localStorage.setItem('todoAppData', JSON.stringify(data));
    }

    // ============================================
    // Todo Management
    // ============================================
    addTodo() {
        const title = this.todoTitle.value.trim();
        const description = this.todoDescription.value.trim();

        if (!title) {
            this.showToast('할 일 이름을 입력해주세요.', 'error');
            return;
        }

        const todo = {
            id: this.generateId(),
            title,
            description,
            createdAt: this.getToday()
        };

        this.todos.push(todo);
        this.completions[todo.id] = {};
        this.saveData();

        // Reset form
        this.todoTitle.value = '';
        this.todoDescription.value = '';

        // Re-render
        this.renderManageTab();
        this.renderTodayTab();

        this.showToast('할 일이 추가되었습니다!', 'success');
    }

    deleteTodo(id) {
        if (!confirm('이 할 일을 삭제하시겠습니까?')) {
            return;
        }

        this.todos = this.todos.filter(todo => todo.id !== id);
        delete this.completions[id];
        this.saveData();

        this.renderManageTab();
        this.renderTodayTab();

        this.showToast('할 일이 삭제되었습니다.', 'success');
    }

    // ============================================
    // Completion Management
    // ============================================
    toggleCompletion(todoId) {
        const today = this.getToday();

        if (!this.completions[todoId]) {
            this.completions[todoId] = {};
        }

        this.completions[todoId][today] = !this.completions[todoId][today];
        this.saveData();

        this.renderTodayTab();
    }

    isCompletedToday(todoId) {
        const today = this.getToday();
        return this.completions[todoId] && this.completions[todoId][today];
    }

    getCompletionRate(todoId, days = 7) {
        if (!this.completions[todoId]) return 0;

        let completed = 0;
        const today = new Date();

        for (let i = 0; i < days; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = this.formatDate(date);

            if (this.completions[todoId][dateStr]) {
                completed++;
            }
        }

        return Math.round((completed / days) * 100);
    }

    // ============================================
    // Rendering - Today Tab
    // ============================================
    renderTodayTab() {
        this.renderChecklist();
        this.renderHeatmap();
        this.updateProgress();
    }

    renderChecklist() {
        if (this.todos.length === 0) {
            this.checklistContainer.innerHTML = `
                <div class="empty-state">
                    <p>아직 등록된 할 일이 없습니다.</p>
                    <p class="empty-hint">'할 일 관리' 탭에서 새로운 할 일을 추가해보세요!</p>
                </div>
            `;
            return;
        }

        this.checklistContainer.innerHTML = this.todos.map(todo => {
            const isCompleted = this.isCompletedToday(todo.id);
            const rate7 = this.getCompletionRate(todo.id, 7);
            const rate30 = this.getCompletionRate(todo.id, 30);

            return `
                <div class="checklist-item ${isCompleted ? 'completed' : ''}" data-id="${todo.id}">
                    <label class="custom-checkbox">
                        <input type="checkbox" ${isCompleted ? 'checked' : ''} onchange="app.toggleCompletion('${todo.id}')">
                        <span class="checkbox-mark"></span>
                    </label>
                    <div class="checklist-content">
                        <h3>${this.escapeHtml(todo.title)}</h3>
                        ${todo.description ? `<p>${this.escapeHtml(todo.description)}</p>` : ''}
                        <div class="checklist-stats">
                            <span class="stat-item">📊 7일: ${rate7}%</span>
                            <span class="stat-item">📈 30일: ${rate30}%</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateProgress() {
        const total = this.todos.length;
        const completed = this.todos.filter(todo => this.isCompletedToday(todo.id)).length;

        this.completedCount.textContent = completed;
        this.totalCount.textContent = total;
    }

    renderHeatmap() {
        const year = this.currentMonth.getFullYear();
        const month = this.currentMonth.getMonth();

        // Update month label
        const monthNames = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
        document.getElementById('currentMonth').textContent = `${year}년 ${monthNames[month]}`;

        // Get first day of month and total days
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const totalDays = lastDay.getDate();
        const startDayOfWeek = firstDay.getDay();

        // Create calendar grid
        let html = '';

        // Add empty cells for days before month starts
        for (let i = 0; i < startDayOfWeek; i++) {
            html += '<div class="heatmap-day" style="opacity: 0; pointer-events: none;"></div>';
        }

        // Add days of month
        const today = new Date();
        for (let day = 1; day <= totalDays; day++) {
            const date = new Date(year, month, day);
            const dateStr = this.formatDate(date);
            const isFuture = date > today;

            // Calculate completion level for this day
            let level = 0;
            if (!isFuture) {
                const completedCount = this.todos.filter(todo =>
                    this.completions[todo.id] && this.completions[todo.id][dateStr]
                ).length;

                if (this.todos.length > 0) {
                    const percentage = (completedCount / this.todos.length) * 100;
                    if (percentage === 0) level = 0;
                    else if (percentage <= 25) level = 1;
                    else if (percentage <= 50) level = 2;
                    else if (percentage <= 75) level = 3;
                    else level = 4;
                }
            }

            const futureClass = isFuture ? 'future' : '';
            html += `
                <div class="heatmap-day ${futureClass}" data-level="${level}" data-date="${dateStr}">
                    <div class="heatmap-tooltip">
                        ${dateStr}: ${isFuture ? '미래' : this.getCompletionText(dateStr)}
                    </div>
                </div>
            `;
        }

        this.heatmapContainer.innerHTML = html;
    }

    getCompletionText(dateStr) {
        const completedTodos = this.todos.filter(todo =>
            this.completions[todo.id] && this.completions[todo.id][dateStr]
        );
        const completed = completedTodos.length;
        const total = this.todos.length;

        if (total === 0) return '할 일 없음';
        return `${completed}/${total} 완료`;
    }

    changeMonth(delta) {
        this.currentMonth.setMonth(this.currentMonth.getMonth() + delta);
        this.renderHeatmap();
    }

    // ============================================
    // Rendering - Manage Tab
    // ============================================
    renderManageTab() {
        this.renderTodoList();
        this.updateTodoCount();
    }

    renderTodoList() {
        if (this.todos.length === 0) {
            this.todoListContainer.innerHTML = `
                <div class="empty-state">
                    <p>아직 등록된 할 일이 없습니다.</p>
                </div>
            `;
            return;
        }

        this.todoListContainer.innerHTML = this.todos.map(todo => {
            const totalDays = this.getTotalDaysSince(todo.createdAt);
            const completedDays = this.getCompletedDays(todo.id);
            const completionRate = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;

            return `
                <div class="todo-item" data-id="${todo.id}">
                    <div class="todo-info">
                        <h3>${this.escapeHtml(todo.title)}</h3>
                        ${todo.description ? `<p>${this.escapeHtml(todo.description)}</p>` : ''}
                        <div class="todo-meta">
                            <span>📅 등록: ${todo.createdAt}</span>
                            <span>📊 완료율: ${completionRate}% (${completedDays}/${totalDays}일)</span>
                        </div>
                    </div>
                    <div class="todo-actions">
                        <button class="btn-danger" onclick="app.deleteTodo('${todo.id}')">삭제</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateTodoCount() {
        this.todoCountBadge.textContent = `${this.todos.length}개`;
    }

    getCompletedDays(todoId) {
        if (!this.completions[todoId]) return 0;
        return Object.values(this.completions[todoId]).filter(Boolean).length;
    }

    getTotalDaysSince(dateStr) {
        const start = new Date(dateStr);
        const today = new Date();
        const diffTime = Math.abs(today - start);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays + 1; // Include start day
    }

    // ============================================
    // Utility Functions
    // ============================================
    getToday() {
        return this.formatDate(new Date());
    }

    formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    updateCurrentDate() {
        const today = new Date();
        const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
        const dateStr = today.toLocaleDateString('ko-KR', options);
        document.getElementById('currentDate').textContent = dateStr;
    }

    generateId() {
        return `todo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showToast(message, type = 'success') {
        this.toast.textContent = message;
        this.toast.className = `toast ${type} show`;

        setTimeout(() => {
            this.toast.classList.remove('show');
        }, 3000);
    }
}

// ============================================
// Initialize App
// ============================================
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new TodoApp();
});
