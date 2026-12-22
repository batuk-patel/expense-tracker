// API Configuration
const API_BASE = '/api';
const TOLL_API = `${API_BASE}/toll-entries`;
const FUEL_API = `${API_BASE}/fuel-entries`;
const ACCOMMODATION_API = `${API_BASE}/accommodation-entries`;
const FOOD_API = `${API_BASE}/food-entries`;
const TRIP_API = `${API_BASE}/trips`;
const CUSTOM_EXPENSE_API = `${API_BASE}/custom-expense-entries`;
const LOCATION_API = `${API_BASE}/location/reverse`;

// State
let tollEntries = [];
let fuelEntries = [];
let accommodationEntries = [];
let foodEntries = [];
let customExpenseEntries = [];
let trips = [];
let tripCustomFields = [];
let allTripCustomFields = [];
let currentTripFilter = 'all';
let currentActivityFilter = 'all';
let selectedExpenseCategory = null;
let selectedCustomFieldId = null;

const APP_TIMEZONE = 'Asia/Kolkata';

// DOM Elements
const timeEl = document.getElementById('live-time');
const dateEl = document.getElementById('live-date');

const totalCombinedEl = document.getElementById('val-total-combined');
const totalTollEl = document.getElementById('val-total-toll');
const totalFuelEl = document.getElementById('val-total-fuel');
const totalAccommodationEl = document.getElementById('val-total-accommodation');
const totalFoodEl = document.getElementById('val-total-food');
const totalLitersEl = document.getElementById('val-total-liters');

const combinedMetaEl = document.getElementById('val-combined-percentage');
const tollCountEl = document.getElementById('val-toll-count');
const fuelCountEl = document.getElementById('val-fuel-count');
const accommodationCountEl = document.getElementById('val-accommodation-count');
const foodCountEl = document.getElementById('val-food-count');
const badgeTollCountEl = document.getElementById('badge-toll-count');
const badgeFuelCountEl = document.getElementById('badge-fuel-count');
const badgeAccommodationCountEl = document.getElementById('badge-accommodation-count');
const badgeFoodCountEl = document.getElementById('badge-food-count');

const tollForm = document.getElementById('toll-form');
const fuelForm = document.getElementById('fuel-form');
const accommodationForm = document.getElementById('accommodation-form');
const foodForm = document.getElementById('food-form');

const tollLogsList = document.getElementById('toll-logs-list');
const fuelLogsList = document.getElementById('fuel-logs-list');
const accommodationLogsList = document.getElementById('accommodation-logs-list');
const foodLogsList = document.getElementById('food-logs-list');
const combinedLogsList = document.getElementById('combined-logs-list');

const toastEl = document.getElementById('toast');

// New Trip DOM Elements
const tripFilterSelect = document.getElementById('trip-filter-select');
const activityFilterSelect = document.getElementById('activity-filter-select');
const tollTripSelect = document.getElementById('toll-trip');
const fuelTripSelect = document.getElementById('fuel-trip');
const accommodationTripSelect = document.getElementById('accommodation-trip');
const foodTripSelect = document.getElementById('food-trip');
const tripForm = document.getElementById('trip-form');
const tripPanel = document.getElementById('panel-create-trip');
const toggleTripFormBtn = document.getElementById('btn-toggle-trip-form');
const cancelTripBtn = document.getElementById('btn-cancel-trip');
const themeToggleBtn = document.getElementById('btn-toggle-theme');
const themeModeLabel = document.getElementById('theme-mode-label');

const btnToggleRenameTrip = document.getElementById('btn-toggle-rename-trip');
const renameTripPanel = document.getElementById('panel-rename-trip');
const renameTripForm = document.getElementById('rename-trip-form');
const cancelRenameTripBtn = document.getElementById('btn-cancel-rename-trip');
const customFieldsPanel = document.getElementById('panel-custom-fields');
const customFieldsTripNameEl = document.getElementById('custom-fields-trip-name');
const customFieldForm = document.getElementById('custom-field-form');
const customFieldsList = document.getElementById('custom-fields-list');
const cardCustomExpenseForm = document.getElementById('card-custom-expense-form');
const cardCustomExpenseLogs = document.getElementById('card-custom-expense-logs');
const customExpenseForm = document.getElementById('custom-expense-form');
const customExpenseFieldSelect = document.getElementById('custom-expense-field');
const customExpenseAmountGroup = document.getElementById('custom-expense-amount-group');
const customExpenseTextGroup = document.getElementById('custom-expense-text-group');
const customExpenseNumberGroup = document.getElementById('custom-expense-number-group');
const customExpenseFieldGroup = document.getElementById('custom-expense-field-group');
const expenseCategoryButtons = document.getElementById('expense-category-buttons');
const expenseCategoryPanel = document.getElementById('expense-category-panel');
const customLogsList = document.getElementById('custom-logs-list');
const customFieldHistoryCards = new Map();
const customFieldKpiCards = new Map();
const historyPanelFilters = new Map();
const historyPanelViews = new Map();
const historyPage = document.getElementById('history-page');
const historyPageTitle = document.getElementById('history-page-title');
const historyPageContent = document.getElementById('history-page-content');
const historyBackButton = document.getElementById('btn-history-back');
const historyCards = {
    combined: { card: document.getElementById('card-combined-logs'), title: 'Combined Expenses' },
    toll: { card: document.getElementById('card-toll-logs'), title: 'Toll Payments' },
    fuel: { card: document.getElementById('card-fuel-logs'), title: 'Fuel Purchases' },
    accommodation: { card: document.getElementById('card-accommodation-logs'), title: 'Accommodation' },
    food: { card: document.getElementById('card-food-logs'), title: 'Food Expenses' },
    custom: { card: cardCustomExpenseLogs, title: 'Custom Expenses' }
};
let lastHistoryTrigger = null;

let currentTheme = 'light';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('themeMode');
    currentTheme = savedTheme || 'light';
    applyTheme(currentTheme);

    const savedFilter = localStorage.getItem('currentTripFilter');
    if (savedFilter) currentTripFilter = savedFilter;

    const savedActivity = localStorage.getItem('currentActivityFilter');
    if (savedActivity) currentActivityFilter = savedActivity;

    setupPageSections();
    startClock();
    fetchData();
    setupEventListeners();
});

function setupPageSections() {
    const main = document.querySelector('.main-split');
    const formColumn = main?.querySelector('.form-column');
    const logsColumn = main?.querySelector('.logs-column');

    if (formColumn) expenseCategoryPanel.appendChild(formColumn);
    if (logsColumn) historyPageContent.appendChild(logsColumn);
    main?.remove();
}

function openHistory(category, trigger) {
    const history = historyCards[category] || customFieldHistoryCards.get(category);
    if (!history) return;

    historyPageContent.querySelectorAll('.logs-card').forEach(card => card.classList.add('hidden'));
    history.card.classList.remove('hidden');
    historyPageTitle.textContent = `${history.title} History`;
    historyPage.classList.remove('hidden');
    historyPage.scrollTop = 0;
    document.body.classList.add('history-open');
    lastHistoryTrigger = trigger;
    historyBackButton.focus();
}

function closeHistory() {
    historyPage.classList.add('hidden');
    document.body.classList.remove('history-open');
    if (lastHistoryTrigger) lastHistoryTrigger.focus();
}

// Real-Time Clock
function startClock() {
    const updateTime = () => {
        const now = new Date();
        timeEl.textContent = now.toLocaleTimeString('en-IN', { hour12: true, timeZone: APP_TIMEZONE });
        dateEl.textContent = now.toLocaleDateString('en-IN', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
            timeZone: APP_TIMEZONE
        });
    };
    updateTime();
    setInterval(updateTime, 1000);
}

function currentEntryTime() {
    return new Date().toISOString();
}

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    currentTheme = theme;
    themeModeLabel.textContent = theme === 'light' ? 'Light Mode' : 'Dark Mode';
    themeToggleBtn.setAttribute('aria-pressed', theme === 'light');
    localStorage.setItem('themeMode', theme);
}

// Fetch All Data
async function fetchData() {
    try {
        const [tollRes, fuelRes, accommodationRes, foodRes, tripRes, customRes] = await Promise.all([
            fetch(TOLL_API),
            fetch(FUEL_API),
            fetch(ACCOMMODATION_API),
            fetch(FOOD_API),
            fetch(TRIP_API),
            fetch(CUSTOM_EXPENSE_API)
        ]);

        if (tollRes.ok) tollEntries = await tollRes.json();
        if (fuelRes.ok) fuelEntries = await fuelRes.json();
        if (accommodationRes.ok) accommodationEntries = await accommodationRes.json();
        if (foodRes.ok) foodEntries = await foodRes.json();
        if (tripRes.ok) trips = await tripRes.json();
        if (customRes.ok) customExpenseEntries = await customRes.json();

        updateTripDropdowns();
        await updateTripSpecificPanels();
        updateUI();
    } catch (err) {
        console.error('Error fetching data:', err);
        showToast('Could not load entries from server.', true);
    }
}

function getSelectedTripId() {
    if (currentTripFilter === 'all' || currentTripFilter === 'none') return null;
    return parseInt(currentTripFilter, 10);
}

function propagateTripName(tripId, newName, newDescription) {
    const updateTripRef = (entry) => {
        if (entry.trip && entry.trip.id === tripId) {
            entry.trip.name = newName;
            if (newDescription !== undefined) {
                entry.trip.description = newDescription;
            }
        }
    };
    tollEntries.forEach(updateTripRef);
    fuelEntries.forEach(updateTripRef);
    accommodationEntries.forEach(updateTripRef);
    foodEntries.forEach(updateTripRef);
    customExpenseEntries.forEach(updateTripRef);
}

async function fetchCustomFieldsForTrip(tripId) {
    if (!tripId) {
        tripCustomFields = [];
        return;
    }
    try {
        const res = await fetch(`${TRIP_API}/${tripId}/custom-fields`);
        if (res.ok) {
            tripCustomFields = await res.json();
        } else {
            tripCustomFields = [];
        }
    } catch (err) {
        console.error('Error fetching custom fields:', err);
        tripCustomFields = [];
    }
}

async function fetchCustomFieldsForAllTrips() {
    let failedRequests = 0;
    const fieldLists = await Promise.all(trips.map(async trip => {
        try {
            const res = await fetch(`${TRIP_API}/${trip.id}/custom-fields`);
            if (!res.ok) {
                throw new Error(`Request failed with status ${res.status}`);
            }
            return await res.json();
        } catch (err) {
            failedRequests++;
            console.error(`Error fetching custom fields for trip ${trip.name}:`, err);
            return [];
        }
    }));

    allTripCustomFields = fieldLists.flat();
    if (failedRequests > 0) {
        showToast('Some trip custom fields could not be loaded.', true);
    }
}

async function updateTripSpecificPanels() {
    const tripId = getSelectedTripId();
    const hasTrip = tripId !== null;

    btnToggleRenameTrip.classList.toggle('hidden', !hasTrip);
    customFieldsPanel.classList.toggle('hidden', !hasTrip);
    cardCustomExpenseForm.classList.toggle('hidden', !hasTrip);
    cardCustomExpenseLogs.classList.toggle('hidden', !hasTrip);

    if (!hasTrip) {
        renameTripPanel.classList.add('hidden');
        tripCustomFields = [];
        if (currentTripFilter === 'all') {
            await fetchCustomFieldsForAllTrips();
        } else {
            allTripCustomFields = [];
        }
        renderCustomFieldsList();
        updateCustomExpenseFieldSelect();
        return;
    }

    const trip = trips.find(t => t.id === tripId);
    if (trip) {
        customFieldsTripNameEl.textContent = trip.name;
    }

    await fetchCustomFieldsForTrip(tripId);
    renderCustomFieldsList();
    updateCustomExpenseFieldSelect();
}

function renderCustomFieldsList() {
    if (tripCustomFields.length === 0) {
        customFieldsList.innerHTML = '<p class="panel-hint">No custom fields yet. Add one above.</p>';
        return;
    }

    customFieldsList.innerHTML = tripCustomFields.map(field => `
        <div class="custom-field-item" data-id="${field.id}">
            <div>
                <strong>${escapeHTML(field.name)}</strong>
                <span class="badge badge-orange">${field.fieldType}</span>
            </div>
            <button type="button" class="btn-delete" aria-label="Delete field" onclick="deleteCustomField(${field.id})">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
            </button>
        </div>
    `).join('');
}

function updateCustomExpenseFieldSelect() {
    customExpenseFieldSelect.innerHTML = '<option value="">Select a field...</option>';
    tripCustomFields.forEach(field => {
        const opt = document.createElement('option');
        opt.value = field.id;
        opt.textContent = `${field.name} (${field.fieldType})`;
        opt.dataset.fieldType = field.fieldType;
        customExpenseFieldSelect.appendChild(opt);
    });
    if (selectedExpenseCategory === 'custom' && tripCustomFields.some(field => field.id === selectedCustomFieldId)) {
        customExpenseFieldSelect.value = selectedCustomFieldId;
    }
    renderExpenseCategoryButtons();
    updateCustomExpenseInputVisibility();
}

function renderExpenseCategoryButtons() {
    expenseCategoryButtons.querySelectorAll('[data-category="custom"]').forEach(button => button.remove());

    if (selectedExpenseCategory === 'custom' && !tripCustomFields.some(field => field.id === selectedCustomFieldId)) {
        selectedExpenseCategory = null;
        selectedCustomFieldId = null;
    }

    tripCustomFields.forEach(field => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'category-button category-orange';
        button.dataset.category = 'custom';
        button.dataset.fieldId = field.id;
        button.textContent = field.name;
        button.setAttribute('aria-pressed', 'false');
        expenseCategoryButtons.appendChild(button);
    });
    updateExpenseCategoryButtons();
}

function updateExpenseCategoryButtons() {
    expenseCategoryButtons.querySelectorAll('.category-button').forEach(button => {
        const category = button.dataset.category;
        const visibleForFilter = currentActivityFilter === 'all' || currentActivityFilter === category;
        button.classList.toggle('hidden', !visibleForFilter);
        const isSelected = selectedExpenseCategory === category
            && (category !== 'custom' || Number(button.dataset.fieldId) === selectedCustomFieldId);
        button.setAttribute('aria-pressed', isSelected);
    });
}

function updateCustomExpenseInputVisibility() {
    const selected = customExpenseFieldSelect.selectedOptions[0];
    const fieldType = selected ? selected.dataset.fieldType : null;

    customExpenseAmountGroup.classList.toggle('hidden', fieldType !== 'AMOUNT');
    customExpenseTextGroup.classList.toggle('hidden', fieldType !== 'TEXT');
    customExpenseNumberGroup.classList.toggle('hidden', fieldType !== 'NUMBER');

    document.getElementById('custom-expense-amount').required = fieldType === 'AMOUNT';
    document.getElementById('custom-expense-text').required = fieldType === 'TEXT';
    document.getElementById('custom-expense-number').required = fieldType === 'NUMBER';
}

// Update all Trip drop-down selectors
function updateTripDropdowns() {
    // Reset options
    tripFilterSelect.innerHTML = `
        <option value="all">All Expenses</option>
        <option value="none">General (No Trip)</option>
    `;
    tollTripSelect.innerHTML = `<option value="none">General / No Trip</option>`;
    fuelTripSelect.innerHTML = `<option value="none">General / No Trip</option>`;
    accommodationTripSelect.innerHTML = `<option value="none">General / No Trip</option>`;
    foodTripSelect.innerHTML = `<option value="none">General / No Trip</option>`;

    const editTripSelect = document.getElementById('edit-trip');
    if (editTripSelect) editTripSelect.innerHTML = `<option value="none">General / No Trip</option>`;

    // Sort trips by date descending
    trips.sort((a, b) => new Date(b.startDate) - new Date(a.startDate));

    trips.forEach(trip => {
        const makeOpt = () => {
            const o = document.createElement('option');
            o.value = trip.id;
            o.textContent = trip.name;
            return o;
        };
        tripFilterSelect.appendChild(makeOpt());
        tollTripSelect.appendChild(makeOpt());
        fuelTripSelect.appendChild(makeOpt());
        accommodationTripSelect.appendChild(makeOpt());
        foodTripSelect.appendChild(makeOpt());
        if (editTripSelect) editTripSelect.appendChild(makeOpt());
    });

    // Validate and restore active filter choice
    const exists = trips.some(t => t.id.toString() === currentTripFilter);
    if (currentTripFilter !== 'all' && currentTripFilter !== 'none' && !exists) {
        currentTripFilter = 'all';
        localStorage.setItem('currentTripFilter', 'all');
    }
    tripFilterSelect.value = currentTripFilter;
    if (activityFilterSelect) activityFilterSelect.value = currentActivityFilter;

    // Set link options to match filter defaults
    if (currentTripFilter !== 'all' && currentTripFilter !== 'none') {
        tollTripSelect.value = currentTripFilter;
        fuelTripSelect.value = currentTripFilter;
        accommodationTripSelect.value = currentTripFilter;
        foodTripSelect.value = currentTripFilter;
    } else {
        tollTripSelect.value = 'none';
        fuelTripSelect.value = 'none';
        accommodationTripSelect.value = 'none';
        foodTripSelect.value = 'none';
    }
}

// Update UI (Stats & Logs List based on trip + activity filter)
function updateUI() {
    let filteredTolls = [...tollEntries];
    let filteredFuels = [...fuelEntries];
    let filteredAccommodation = [...accommodationEntries];
    let filteredFood = [...foodEntries];
    let filteredCustom = [...customExpenseEntries];

    if (currentTripFilter === 'none') {
        filteredTolls = tollEntries.filter(item => !item.trip);
        filteredFuels = fuelEntries.filter(item => !item.trip);
        filteredAccommodation = accommodationEntries.filter(item => !item.trip);
        filteredFood = foodEntries.filter(item => !item.trip);
        filteredCustom = [];
    } else if (currentTripFilter !== 'all') {
        const tripId = parseInt(currentTripFilter);
        filteredTolls = tollEntries.filter(item => item.trip && item.trip.id === tripId);
        filteredFuels = fuelEntries.filter(item => item.trip && item.trip.id === tripId);
        filteredAccommodation = accommodationEntries.filter(item => item.trip && item.trip.id === tripId);
        filteredFood = foodEntries.filter(item => item.trip && item.trip.id === tripId);
        filteredCustom = customExpenseEntries.filter(item => item.trip && item.trip.id === tripId);
    }

    // Activity filter: show/hide sections
    const act = currentActivityFilter;
    const showToll  = act === 'all' || act === 'toll';
    const showFuel  = act === 'all' || act === 'fuel';
    const showStay  = act === 'all' || act === 'accommodation';
    const showFood  = act === 'all' || act === 'food';

    const cardTollForm = document.getElementById('card-toll-form');
    const cardFuelForm = document.getElementById('card-fuel-form');
    const cardAccForm  = document.getElementById('card-accommodation-form');
    const cardFoodForm = document.getElementById('card-food-form');
    cardTollForm?.classList.toggle('hidden', !showToll || selectedExpenseCategory !== 'toll');
    cardFuelForm?.classList.toggle('hidden', !showFuel || selectedExpenseCategory !== 'fuel');
    cardAccForm?.classList.toggle('hidden', !showStay || selectedExpenseCategory !== 'accommodation');
    cardFoodForm?.classList.toggle('hidden', !showFood || selectedExpenseCategory !== 'food');
    cardCustomExpenseForm?.classList.toggle('hidden', !getSelectedTripId() || selectedExpenseCategory !== 'custom');
    customExpenseFieldGroup.classList.toggle('hidden', selectedExpenseCategory === 'custom');

    updateExpenseCategoryButtons();

    filteredTolls.sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime));
    filteredFuels.sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime));
    filteredAccommodation.sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime));
    filteredFood.sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime));
    filteredCustom.sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime));

    const totalToll = filteredTolls.reduce((sum, item) => sum + item.amount, 0);
    const totalFuel = filteredFuels.reduce((sum, item) => sum + item.amount, 0);
    const totalAccommodation = filteredAccommodation.reduce((sum, item) => sum + item.amount, 0);
    const totalFood = filteredFood.reduce((sum, item) => sum + item.amount, 0);
    const totalCustom = filteredCustom
        .filter(item => item.customField && item.customField.fieldType === 'AMOUNT' && item.amount != null)
        .reduce((sum, item) => sum + item.amount, 0);
    const totalLiters = filteredFuels.reduce((sum, item) => sum + item.liters, 0);
    const combinedTotal = totalToll + totalFuel + totalAccommodation + totalFood + totalCustom;

    totalCombinedEl.textContent = formatCurrency(combinedTotal);
    totalTollEl.textContent = formatCurrency(totalToll);
    totalFuelEl.textContent = formatCurrency(totalFuel);
    totalAccommodationEl.textContent = formatCurrency(totalAccommodation);
    totalFoodEl.textContent = formatCurrency(totalFood);
    totalLitersEl.textContent = `${totalLiters.toFixed(2)} L`;
    renderCustomFieldSummaries(filteredCustom);

    tollCountEl.textContent = `${filteredTolls.length} payment${filteredTolls.length === 1 ? '' : 's'}`;
    fuelCountEl.textContent = `${filteredFuels.length} log${filteredFuels.length === 1 ? '' : 's'}`;
    accommodationCountEl.textContent = `${filteredAccommodation.length} log${filteredAccommodation.length === 1 ? '' : 's'}`;
    foodCountEl.textContent = `${filteredFood.length} log${filteredFood.length === 1 ? '' : 's'}`;
    badgeTollCountEl.textContent = `${filteredTolls.length} entries`;
    badgeFuelCountEl.textContent = `${filteredFuels.length} entries`;
    badgeAccommodationCountEl.textContent = `${filteredAccommodation.length} entries`;
    badgeFoodCountEl.textContent = `${filteredFood.length} entries`;

    if (combinedTotal > 0) {
        const tollPct = ((totalToll / combinedTotal) * 100).toFixed(0);
        const fuelPct = ((totalFuel / combinedTotal) * 100).toFixed(0);
        const accommodationPct = ((totalAccommodation / combinedTotal) * 100).toFixed(0);
        const foodPct = ((totalFood / combinedTotal) * 100).toFixed(0);
        const customPct = totalCustom > 0 ? ((totalCustom / combinedTotal) * 100).toFixed(0) : null;
        let meta = `Toll (${tollPct}%) • Fuel (${fuelPct}%) • Stay (${accommodationPct}%) • Food (${foodPct}%)`;
        if (customPct) meta += ` • Custom (${customPct}%)`;
        combinedMetaEl.textContent = meta;
    } else {
        combinedMetaEl.textContent = 'No expenses logged';
    }

    renderTollLogs(filteredTolls);
    renderFuelLogs(filteredFuels);
    renderAccommodationLogs(filteredAccommodation);
    renderFoodLogs(filteredFood);
    renderCustomLogs(filteredCustom);
    renderCombinedLogs(filteredTolls, filteredFuels, filteredAccommodation, filteredFood, filteredCustom);
}

function renderCustomFieldSummaries(entries) {
    const dashboard = document.querySelector('.dashboard-grid');
    const logsColumn = document.querySelector('.logs-column');
    if (!dashboard || !logsColumn) return;

    const fieldsById = new Map();
    const availableFields = currentTripFilter === 'all' ? allTripCustomFields : tripCustomFields;
    availableFields.forEach(field => fieldsById.set(Number(field.id), field));
    entries.forEach(entry => {
        if (entry.customField) {
            const fieldId = Number(entry.customField.id);
            fieldsById.set(fieldId, {
                ...entry.customField,
                ...fieldsById.get(fieldId)
            });
        }
    });

    const fields = [...fieldsById.values()].sort((a, b) =>
        (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name));
    const activeFieldIds = new Set(fields.map(field => Number(field.id)));

    customFieldKpiCards.forEach((card, fieldId) => {
        if (!activeFieldIds.has(fieldId)) {
            card.remove();
            customFieldKpiCards.delete(fieldId);
        }
    });
    customFieldHistoryCards.forEach((history, key) => {
        const fieldId = Number(key.slice('custom:'.length));
        if (!activeFieldIds.has(fieldId)) {
            history.card.remove();
            customFieldHistoryCards.delete(key);
            historyPanelFilters.delete(key);
            historyPanelViews.delete(key);
        }
    });

    fields.forEach(field => {
        const fieldId = Number(field.id);
        const fieldEntries = entries.filter(entry =>
            entry.customField && Number(entry.customField.id) === fieldId);
        const countLabel = `${fieldEntries.length} entr${fieldEntries.length === 1 ? 'y' : 'ies'}`;
        const fieldLabel = currentTripFilter === 'all' && field.trip && field.trip.name
            ? `${field.name} · ${field.trip.name}`
            : field.name;
        let summary;
        let meta;

        if (field.fieldType === 'AMOUNT') {
            const total = fieldEntries.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0);
            summary = formatCurrency(total);
            meta = countLabel;
        } else if (field.fieldType === 'NUMBER') {
            const total = fieldEntries.reduce((sum, entry) => sum + (Number(entry.numberValue) || 0), 0);
            summary = total.toLocaleString('en-IN', { maximumFractionDigits: 2 });
            meta = `Number total · ${countLabel}`;
        } else {
            summary = countLabel;
            meta = 'Text field';
        }

        let card = customFieldKpiCards.get(fieldId);
        if (!card) {
            card = document.createElement('div');
            card.className = 'kpi-card custom-field-kpi';
            card.dataset.customFieldId = fieldId;
            card.setAttribute('role', 'button');
            card.tabIndex = 0;
            card.innerHTML = `
                <div class="kpi-content">
                    <span class="kpi-label"></span>
                    <span class="kpi-value"></span>
                    <span class="kpi-meta"></span>
                </div>
                <div class="kpi-icon-wrapper circle-orange" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                </div>`;
            customFieldKpiCards.set(fieldId, card);
        }
        card.querySelector('.kpi-label').textContent = fieldLabel;
        card.querySelector('.kpi-value').textContent = summary;
        card.querySelector('.kpi-meta').textContent = meta;
        card.setAttribute('aria-label', `${fieldLabel}: ${summary}. View history.`);
        dashboard.appendChild(card);

        const historyKey = `custom:${fieldId}`;
        let history = customFieldHistoryCards.get(historyKey);
        if (!history) {
            const panel = document.createElement('section');
            panel.className = 'logs-card hidden custom-field-history';
            panel.innerHTML = `
                <div class="logs-header">
                    <h2 class="card-title"></h2>
                    <span class="badge badge-orange"></span>
                </div>
                <div class="logs-list-wrapper"></div>`;
            history = {
                card: panel,
                title: fieldLabel,
                list: panel.querySelector('.logs-list-wrapper')
            };
            customFieldHistoryCards.set(historyKey, history);
        }
        history.title = fieldLabel;
        history.card.querySelector('.card-title').textContent = `${history.title} History`;
        registerHistoryPanel(historyKey, history.card, fieldEntries, {
            locationForEntry: entry => entry.location,
            summaryLabel: field.fieldType === 'NUMBER' ? 'Filtered number total'
                : field.fieldType === 'TEXT' ? 'Filtered entries' : 'Filtered total',
            summarize: filtered => {
                if (field.fieldType === 'AMOUNT') {
                    return formatCurrency(filtered.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0));
                }
                if (field.fieldType === 'NUMBER') {
                    const total = filtered.reduce((sum, entry) => sum + (Number(entry.numberValue) || 0), 0);
                    return total.toLocaleString('en-IN', { maximumFractionDigits: 2 });
                }
                return `${filtered.length} entr${filtered.length === 1 ? 'y' : 'ies'}`;
            },
            render: filtered => renderCustomLogsInto(history.list, filtered)
        });
        logsColumn.appendChild(history.card);
    });
}

function registerHistoryPanel(key, card, entries, options) {
    let filters = historyPanelFilters.get(key);
    if (!filters) {
        filters = { type: 'all', location: 'all', date: 'all' };
        historyPanelFilters.set(key, filters);
    }

    const toolbar = ensureHistoryFilterControls(card, key);
    const typeValues = options.typeForEntry
        ? [...new Set(entries.map(options.typeForEntry).filter(Boolean).map(value => String(value).trim()).filter(Boolean))].sort()
        : [];
    const locationValues = options.locationForEntry
        ? [...new Set(entries.map(options.locationForEntry).filter(Boolean).map(value => String(value).trim()).filter(Boolean))].sort()
        : [];

    filters.type = updateHistoryFilterSelect(
        toolbar.querySelector('[data-history-filter="type"]'),
        [{ value: 'all', label: 'All types' }, ...typeValues.map(value => ({ value: `type:${value}`, label: value }))],
        filters.type,
        typeValues.length > 0);
    filters.location = updateHistoryFilterSelect(
        toolbar.querySelector('[data-history-filter="location"]'),
        [{ value: 'all', label: 'All locations' }, ...locationValues.map(value => ({ value: `location:${value}`, label: value }))],
        filters.location,
        locationValues.length > 0);
    filters.date = updateHistoryFilterSelect(
        toolbar.querySelector('[data-history-filter="date"]'),
        [
            { value: 'all', label: 'All dates' },
            { value: 'today', label: 'Today' },
            { value: '7days', label: 'Past 7 days' },
            { value: '30days', label: 'Past 30 days' },
            { value: 'month', label: 'This month' }
        ],
        filters.date,
        true);

    historyPanelViews.set(key, { card, entries, options });
    const filteredEntries = entries.filter(entry =>
        matchesHistoryValue(options.typeForEntry, entry, filters.type, 'type:')
        && matchesHistoryValue(options.locationForEntry, entry, filters.location, 'location:')
        && matchesHistoryDate(entry, filters.date));

    const total = options.summarize(filteredEntries);
    card.querySelector('.history-filter-total-label').textContent = options.summaryLabel || 'Filtered total';
    card.querySelector('.history-filter-total-value').textContent = total;
    const badge = card.querySelector('.logs-header .badge');
    if (badge) {
        badge.textContent = `${filteredEntries.length} entr${filteredEntries.length === 1 ? 'y' : 'ies'}`;
    }
    options.render(filteredEntries);
}

function ensureHistoryFilterControls(card, key) {
    card.dataset.historyKey = key;
    let toolbar = card.querySelector('.history-filter-toolbar');
    if (toolbar) return toolbar;

    toolbar = document.createElement('div');
    toolbar.className = 'history-filter-toolbar';
    [
        ['type', 'Type'],
        ['location', 'Location'],
        ['date', 'Date']
    ].forEach(([filter, label]) => {
        const group = document.createElement('label');
        group.className = 'history-filter-group hidden';
        group.dataset.historyFilterGroup = filter;

        const labelText = document.createElement('span');
        labelText.className = 'history-filter-label';
        labelText.textContent = label;

        const selectWrapper = document.createElement('div');
        selectWrapper.className = 'select-wrapper';
        const select = document.createElement('select');
        select.dataset.historyFilter = filter;
        select.setAttribute('aria-label', `Filter history by ${label.toLowerCase()}`);
        selectWrapper.appendChild(select);
        group.append(labelText, selectWrapper);
        toolbar.appendChild(group);
    });

    const summary = document.createElement('div');
    summary.className = 'history-filter-total';
    summary.innerHTML = '<span class="history-filter-total-label"></span><strong class="history-filter-total-value"></strong>';

    card.querySelector('.logs-header').after(toolbar, summary);
    return toolbar;
}

function updateHistoryFilterSelect(select, options, selectedValue, visible) {
    const group = select.closest('.history-filter-group');
    group.classList.toggle('hidden', !visible);
    select.replaceChildren(...options.map(({ value, label }) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        return option;
    }));

    const selectedOptionExists = options.some(option => option.value === selectedValue);
    select.value = selectedOptionExists ? selectedValue : 'all';
    return select.value;
}

function matchesHistoryValue(getValue, entry, selectedValue, prefix) {
    if (!getValue || selectedValue === 'all') return true;
    return `${prefix}${String(getValue(entry) || '').trim()}` === selectedValue;
}

function matchesHistoryDate(entry, filter) {
    if (filter === 'all') return true;

    const date = new Date(entry.entryTime || entry.entry?.entryTime);
    if (!Number.isFinite(date.getTime())) return false;

    const now = new Date();
    if (filter === 'today') {
        return getAppDateKey(date) === getAppDateKey(now);
    }
    if (filter === '7days') {
        return date.getTime() >= now.getTime() - 7 * 24 * 60 * 60 * 1000;
    }
    if (filter === '30days') {
        return date.getTime() >= now.getTime() - 30 * 24 * 60 * 60 * 1000;
    }
    if (filter === 'month') {
        return getAppDateKey(date).slice(0, 7) === getAppDateKey(now).slice(0, 7);
    }
    return true;
}

function getAppDateKey(date) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: APP_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
}

function renderCombinedLogs(tolls, fuels, accommodation, food, custom) {
    const entries = [
        ...tolls.map(entry => ({
            entry,
            category: 'Toll',
            badgeClass: 'badge-blue',
            detail: entry.location || 'Toll expense',
            extra: entry.tollType ? `Toll type: ${entry.tollType}` : null
        })),
        ...fuels.map(entry => ({
            entry,
            category: 'Fuel',
            badgeClass: 'badge-green',
            detail: entry.location || 'Fuel purchase',
            extra: entry.liters != null ? `${entry.liters.toFixed(2)} L` : null
        })),
        ...accommodation.map(entry => ({
            entry,
            category: 'Accommodation',
            badgeClass: 'badge-pink',
            detail: entry.name || 'Accommodation',
            extra: entry.location ? `Location: ${entry.location}` : null
        })),
        ...food.map(entry => ({
            entry,
            category: 'Food',
            badgeClass: 'badge-rose',
            detail: entry.name || 'Food',
            extra: entry.location ? `Location: ${entry.location}` : null
        })),
        ...custom
            .filter(entry => entry.customField && entry.customField.fieldType === 'AMOUNT' && entry.amount != null)
            .map(entry => ({
                entry,
                category: `Custom · ${entry.customField.name}`,
                badgeClass: 'badge-orange',
                detail: 'Custom expense',
                extra: entry.location ? `Location: ${entry.location}` : null
            }))
    ].sort((a, b) => new Date(b.entry.entryTime) - new Date(a.entry.entryTime));

    registerHistoryPanel('combined', historyCards.combined.card, entries, {
        typeForEntry: entry => entry.category,
        locationForEntry: entry => entry.entry.location,
        summarize: filtered => formatCurrency(filtered.reduce((sum, item) => sum + (Number(item.entry.amount) || 0), 0)),
        render: renderCombinedLogItems
    });
}

function renderCombinedLogItems(entries) {
    if (entries.length === 0) {
        combinedLogsList.innerHTML = `
            <div class="empty-state">
                <p>No expenses logged yet.</p>
            </div>`;
        return;
    }

    combinedLogsList.innerHTML = entries.map(({ entry, category, badgeClass, detail, extra }) => `
        <div class="log-item combined-log-item">
            <div class="log-details">
                <div class="log-title-row">
                    <span class="badge ${badgeClass}">${escapeHTML(category)}</span>
                    <span class="log-location">${escapeHTML(detail)}</span>
                </div>
                ${extra ? `<div class="log-note">${escapeHTML(extra)}</div>` : ''}
                ${entry.note ? `<div class="log-note">${escapeHTML(entry.note)}</div>` : ''}
                ${entry.trip ? `<span class="badge-trip-link">${escapeHTML(entry.trip.name)}</span>` : ''}
                <span class="log-time">${formatDateTime(entry.entryTime)}</span>
            </div>
            <div class="log-action-side">
                <span class="log-amount">${formatCurrency(entry.amount)}</span>
            </div>
        </div>
    `).join('');
}

function renderTollLogs(entries) {
    registerHistoryPanel('toll', historyCards.toll.card, entries, {
        typeForEntry: entry => entry.tollType,
        locationForEntry: entry => entry.location,
        summarize: filtered => formatCurrency(filtered.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0)),
        render: renderTollLogsInto
    });
}

function renderTollLogsInto(entries) {
    if (entries.length === 0) {
        tollLogsList.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.5" class="empty-icon"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p>No toll payments logged yet.</p>
            </div>`;
        return;
    }

    tollLogsList.innerHTML = entries.map(entry => `
        <div class="log-item toll-item" data-id="${entry.id}">
            <div class="log-details">
                <div class="log-title-row">
                    <span class="log-location">${escapeHTML(entry.location)}</span>
                    <span class="badge-toll-type ${entry.tollType === 'State' ? 'badge-state' : 'badge-national'}">${entry.tollType}</span>
                    ${entry.trip ? `<span class="badge-trip-link">${escapeHTML(entry.trip.name)}</span>` : ''}
                </div>
                ${entry.note ? `<div class="log-note">${escapeHTML(entry.note)}</div>` : ''}
                <span class="log-time">${formatDateTime(entry.entryTime)}</span>
            </div>
            <div class="log-action-side">
                <span class="log-amount">₹${entry.amount.toFixed(2)}</span>
                <button class="btn-edit" aria-label="Edit entry" onclick="openEditModal('toll', ${entry.id})">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" /></svg>
                </button>
                <button class="btn-delete" aria-label="Delete entry" onclick="deleteToll(${entry.id})">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                </button>
            </div>
        </div>
    `).join('');
}

function renderFuelLogs(entries) {
    registerHistoryPanel('fuel', historyCards.fuel.card, entries, {
        locationForEntry: entry => entry.location,
        summarize: filtered => formatCurrency(filtered.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0)),
        render: renderFuelLogsInto
    });
}

function renderFuelLogsInto(entries) {
    if (entries.length === 0) {
        fuelLogsList.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.5" class="empty-icon"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p>No fuel purchases logged yet.</p>
            </div>`;
        return;
    }

    fuelLogsList.innerHTML = entries.map(entry => `
        <div class="log-item fuel-item" data-id="${entry.id}">
            <div class="log-details">
                <div class="log-title-row">
                    <span class="log-location">${escapeHTML(entry.location)}</span>
                    <span class="log-fuel-liters">${entry.liters.toFixed(2)} L</span>
                    ${entry.trip ? `<span class="badge-trip-link">${escapeHTML(entry.trip.name)}</span>` : ''}
                </div>
                ${entry.note ? `<div class="log-note">${escapeHTML(entry.note)}</div>` : ''}
                <span class="log-time">${formatDateTime(entry.entryTime)}</span>
            </div>
            <div class="log-action-side">
                <span class="log-amount">₹${entry.amount.toFixed(2)}</span>
                <button class="btn-edit" aria-label="Edit entry" onclick="openEditModal('fuel', ${entry.id})">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" /></svg>
                </button>
                <button class="btn-delete" aria-label="Delete entry" onclick="deleteFuel(${entry.id})">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                </button>
            </div>
        </div>
    `).join('');
}

function renderAccommodationLogs(entries) {
    registerHistoryPanel('accommodation', historyCards.accommodation.card, entries, {
        locationForEntry: entry => entry.location,
        summarize: filtered => formatCurrency(filtered.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0)),
        render: renderAccommodationLogsInto
    });
}

function renderAccommodationLogsInto(entries) {
    if (entries.length === 0) {
        accommodationLogsList.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.5" class="empty-icon"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p>No accommodation entries logged yet.</p>
            </div>`;
        return;
    }

    accommodationLogsList.innerHTML = entries.map(entry => `
        <div class="log-item accommodation-item" data-id="${entry.id}">
            <div class="log-details">
                <div class="log-title-row">
                    <span class="log-location">${escapeHTML(entry.name || 'Accommodation')}</span>
                    ${entry.trip ? `<span class="badge-trip-link">${escapeHTML(entry.trip.name)}</span>` : ''}
                </div>
                ${entry.location ? `<div class="log-note">Location: ${escapeHTML(entry.location)}</div>` : ''}
                ${entry.note ? `<div class="log-note">${escapeHTML(entry.note)}</div>` : ''}
                <span class="log-time">${formatDateTime(entry.entryTime)}</span>
            </div>
            <div class="log-action-side">
                <span class="log-amount">₹${entry.amount.toFixed(2)}</span>
                <button class="btn-edit" aria-label="Edit entry" onclick="openEditModal('accommodation', ${entry.id})">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" /></svg>
                </button>
                <button class="btn-delete" aria-label="Delete entry" onclick="deleteAccommodation(${entry.id})">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                </button>
            </div>
        </div>
    `).join('');
}

function renderFoodLogs(entries) {
    registerHistoryPanel('food', historyCards.food.card, entries, {
        locationForEntry: entry => entry.location,
        summarize: filtered => formatCurrency(filtered.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0)),
        render: renderFoodLogsInto
    });
}

function renderFoodLogsInto(entries) {
    if (entries.length === 0) {
        foodLogsList.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.5" class="empty-icon"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p>No food expenses logged yet.</p>
            </div>`;
        return;
    }

    foodLogsList.innerHTML = entries.map(entry => `
        <div class="log-item food-item" data-id="${entry.id}">
            <div class="log-details">
                <div class="log-title-row">
                    <span class="log-location">${escapeHTML(entry.name || 'Food')}</span>
                    ${entry.trip ? `<span class="badge-trip-link">${escapeHTML(entry.trip.name)}</span>` : ''}
                </div>
                ${entry.location ? `<div class="log-note">Location: ${escapeHTML(entry.location)}</div>` : ''}
                ${entry.note ? `<div class="log-note">${escapeHTML(entry.note)}</div>` : ''}
                <span class="log-time">${formatDateTime(entry.entryTime)}</span>
            </div>
            <div class="log-action-side">
                <span class="log-amount">₹${entry.amount.toFixed(2)}</span>
                <button class="btn-edit" aria-label="Edit entry" onclick="openEditModal('food', ${entry.id})">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" /></svg>
                </button>
                <button class="btn-delete" aria-label="Delete entry" onclick="deleteFood(${entry.id})">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                </button>
            </div>
        </div>
    `).join('');
}

function formatCustomValue(entry) {
    if (!entry.customField) return '';
    if (entry.customField.fieldType === 'AMOUNT' && entry.amount != null) {
        return `₹${entry.amount.toFixed(2)}`;
    }
    if (entry.customField.fieldType === 'NUMBER' && entry.numberValue != null) {
        return entry.numberValue.toString();
    }
    if (entry.customField.fieldType === 'TEXT' && entry.textValue) {
        return entry.textValue;
    }
    return '—';
}

function renderCustomLogs(entries) {
    registerHistoryPanel('custom', historyCards.custom.card, entries, {
        typeForEntry: entry => entry.customField && entry.customField.name,
        locationForEntry: entry => entry.location,
        summarize: filtered => formatCurrency(filtered
            .filter(entry => entry.customField && entry.customField.fieldType === 'AMOUNT')
            .reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0)),
        render: filtered => renderCustomLogsInto(customLogsList, filtered)
    });
}

function renderCustomLogsInto(list, entries) {
    if (entries.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <p>No custom entries logged yet.</p>
            </div>`;
        return;
    }

    list.innerHTML = entries.map(entry => `
        <div class="log-item custom-item" data-id="${entry.id}">
            <div class="log-details">
                <div class="log-title-row">
                    <span class="log-location">${escapeHTML(entry.customField ? entry.customField.name : 'Custom')}</span>
                    ${entry.trip ? `<span class="badge-trip-link">${escapeHTML(entry.trip.name)}</span>` : ''}
                </div>
                <div class="log-note">${escapeHTML(formatCustomValue(entry))}</div>
                ${entry.location ? `<div class="log-note">Location: ${escapeHTML(entry.location)}</div>` : ''}
                ${entry.note ? `<div class="log-note">${escapeHTML(entry.note)}</div>` : ''}
                <span class="log-time">${formatDateTime(entry.entryTime)}</span>
            </div>
            <div class="log-action-side">
                ${entry.amount != null ? `<span class="log-amount">₹${entry.amount.toFixed(2)}</span>` : ''}
                <button class="btn-delete" aria-label="Delete entry" onclick="deleteCustomExpense(${entry.id})">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                </button>
            </div>
        </div>
    `).join('');
}

// Event Listeners for Forms and Toolbar
function setupEventListeners() {
    document.addEventListener('click', (event) => {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest('.btn-use-current-location');
        if (button) fillCurrentLocation(button);
    });

    document.querySelectorAll('.kpi-card[data-history-category]').forEach(card => {
        const category = card.dataset.historyCategory;
        card.addEventListener('click', () => openHistory(category, card));
        card.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openHistory(category, card);
            }
        });
    });

    const dashboard = document.querySelector('.dashboard-grid');
    dashboard.addEventListener('click', (event) => {
        const card = event.target.closest('.custom-field-kpi');
        if (card) openHistory(`custom:${card.dataset.customFieldId}`, card);
    });
    dashboard.addEventListener('keydown', (event) => {
        const card = event.target.closest('.custom-field-kpi');
        if (card && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            openHistory(`custom:${card.dataset.customFieldId}`, card);
        }
    });

    historyPageContent.addEventListener('change', (event) => {
        const select = event.target.closest('[data-history-filter]');
        if (!select) return;

        const panel = select.closest('.logs-card');
        const key = panel && panel.dataset.historyKey;
        const view = key && historyPanelViews.get(key);
        const filters = key && historyPanelFilters.get(key);
        if (!view || !filters) return;

        filters[select.dataset.historyFilter] = select.value;
        registerHistoryPanel(key, view.card, view.entries, view.options);
    });

    historyBackButton.addEventListener('click', closeHistory);

    expenseCategoryButtons.addEventListener('click', (e) => {
        const button = e.target.closest('.category-button');
        if (!button) return;

        selectedExpenseCategory = button.dataset.category;
        selectedCustomFieldId = selectedExpenseCategory === 'custom' ? Number(button.dataset.fieldId) : null;
        if (selectedExpenseCategory === 'custom') {
            customExpenseFieldSelect.value = selectedCustomFieldId;
            updateCustomExpenseInputVisibility();
        }
        updateUI();
    });

    // Trip Filter Dropdown Change
    tripFilterSelect.addEventListener('change', async (e) => {
        currentTripFilter = e.target.value;
        localStorage.setItem('currentTripFilter', currentTripFilter);

        if (currentTripFilter !== 'all' && currentTripFilter !== 'none') {
            tollTripSelect.value = currentTripFilter;
            fuelTripSelect.value = currentTripFilter;
            accommodationTripSelect.value = currentTripFilter;
            foodTripSelect.value = currentTripFilter;
        } else {
            tollTripSelect.value = 'none';
            fuelTripSelect.value = 'none';
            accommodationTripSelect.value = 'none';
            foodTripSelect.value = 'none';
        }
        await updateTripSpecificPanels();
        updateUI();
    });

    // Activity Filter Dropdown Change
    if (activityFilterSelect) {
        activityFilterSelect.addEventListener('change', (e) => {
            currentActivityFilter = e.target.value;
            localStorage.setItem('currentActivityFilter', currentActivityFilter);
            updateUI();
        });
    }

    // Toggle Trip Form Panel
    toggleTripFormBtn.addEventListener('click', () => {
        tripPanel.classList.toggle('hidden');
        if (!tripPanel.classList.contains('hidden')) {
            document.getElementById('trip-name').focus();
        }
    });

    cancelTripBtn.addEventListener('click', () => {
        tripPanel.classList.add('hidden');
        tripForm.reset();
    });

    btnToggleRenameTrip.addEventListener('click', () => {
        const tripId = getSelectedTripId();
        if (!tripId) return;
        const trip = trips.find(t => t.id === tripId);
        if (!trip) return;
        document.getElementById('rename-trip-name').value = trip.name;
        document.getElementById('rename-trip-desc').value = trip.description || '';
        renameTripPanel.classList.remove('hidden');
        tripPanel.classList.add('hidden');
    });

    cancelRenameTripBtn.addEventListener('click', () => {
        renameTripPanel.classList.add('hidden');
        renameTripForm.reset();
    });

    renameTripForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const tripId = getSelectedTripId();
        if (!tripId) return;

        const payload = {
            name: document.getElementById('rename-trip-name').value.trim(),
            description: document.getElementById('rename-trip-desc').value.trim() || null
        };

        try {
            const res = await fetch(`${TRIP_API}/${tripId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const updated = await res.json();
                const idx = trips.findIndex(t => t.id === tripId);
                if (idx !== -1) trips[idx] = updated;
                propagateTripName(tripId, updated.name, updated.description);
                updateTripDropdowns();
                await updateTripSpecificPanels();
                renameTripPanel.classList.add('hidden');
                renameTripForm.reset();
                updateUI();
                showToast('Trip updated!');
            } else {
                throw new Error('Rename failed');
            }
        } catch (err) {
            console.error('Error renaming trip:', err);
            showToast('Failed to rename trip.', true);
        }
    });

    customFieldForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const tripId = getSelectedTripId();
        if (!tripId) return;

        const payload = {
            name: document.getElementById('custom-field-name').value.trim(),
            fieldType: document.getElementById('custom-field-type').value
        };

        try {
            const res = await fetch(`${TRIP_API}/${tripId}/custom-fields`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                customFieldForm.reset();
                await fetchCustomFieldsForTrip(tripId);
                renderCustomFieldsList();
                updateCustomExpenseFieldSelect();
                updateUI();
                showToast('Custom field added!');
            } else {
                throw new Error('Add field failed');
            }
        } catch (err) {
            console.error('Error adding custom field:', err);
            showToast('Failed to add custom field.', true);
        }
    });

    customExpenseFieldSelect.addEventListener('change', updateCustomExpenseInputVisibility);

    customExpenseForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const tripId = getSelectedTripId();
        const fieldId = parseInt(customExpenseFieldSelect.value, 10);
        if (!tripId || !fieldId) return;

        const selected = customExpenseFieldSelect.selectedOptions[0];
        const fieldType = selected.dataset.fieldType;

        const payload = {
            tripId,
            customFieldId: fieldId,
            entryTime: currentEntryTime(),
            note: document.getElementById('custom-expense-note').value.trim() || null,
            location: document.getElementById('custom-expense-location').value.trim() || null
        };

        if (fieldType === 'AMOUNT') {
            payload.amount = parseFloat(document.getElementById('custom-expense-amount').value);
        } else if (fieldType === 'TEXT') {
            payload.textValue = document.getElementById('custom-expense-text').value.trim();
        } else if (fieldType === 'NUMBER') {
            payload.numberValue = parseFloat(document.getElementById('custom-expense-number').value);
        }

        try {
            const res = await fetch(CUSTOM_EXPENSE_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                const saved = await res.json();
                customExpenseEntries.unshift(saved);
                customExpenseForm.reset();
                clearLocationStatus('custom-expense-location-status');
                updateCustomExpenseFieldSelect();
                updateUI();
                showToast('Custom entry saved!');
            } else {
                const errText = await res.text();
                console.error('Server error saving custom entry:', errText);
                showToast('Failed to save custom entry.', true);
            }
        } catch (err) {
            console.error('Error saving custom entry:', err);
            showToast('Failed to save custom entry.', true);
        }
    });

    // Save New Trip Submit
    tripForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const tripNameInput = document.getElementById('trip-name');
        const tripDescInput = document.getElementById('trip-desc');

        const payload = {
            name: tripNameInput.value.trim(),
            description: tripDescInput.value.trim() || null,
            startDate: currentEntryTime()
        };

        try {
            const res = await fetch(TRIP_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const savedTrip = await res.json();
                trips.push(savedTrip);
                updateTripDropdowns();
                
                // Set active filter & form default to the new trip
                currentTripFilter = savedTrip.id.toString();
                tripFilterSelect.value = currentTripFilter;
                localStorage.setItem('currentTripFilter', currentTripFilter);
                
                tollTripSelect.value = currentTripFilter;
                fuelTripSelect.value = currentTripFilter;
                accommodationTripSelect.value = currentTripFilter;
                foodTripSelect.value = currentTripFilter;

                tripForm.reset();
                tripPanel.classList.add('hidden');
                await updateTripSpecificPanels();
                updateUI();
                showToast('New trip created!');
            } else {
                throw new Error('Save trip failed');
            }
        } catch (err) {
            console.error('Error saving trip:', err);
            showToast('Failed to save trip.', true);
        }
    });

    // Toll Form Submit
    tollForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const amountInput = document.getElementById('toll-amount');
        const locationInput = document.getElementById('toll-location');
        const tollTypeInput = document.querySelector('input[name="toll-type"]:checked');
        const noteInput = document.getElementById('toll-note');
        const tripVal = tollTripSelect.value;

        const payload = {
            amount: parseFloat(amountInput.value),
            location: locationInput.value.trim(),
            tollType: tollTypeInput ? tollTypeInput.value : 'National',
            note: noteInput.value.trim() || null,
            entryTime: currentEntryTime(),
            trip: tripVal === 'none' ? null : { id: parseInt(tripVal) }
        };

        try {
            const res = await fetch(TOLL_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const saved = await res.json();
                tollEntries.unshift(saved);
                updateUI();
                tollForm.reset();
                clearLocationStatus('toll-location-status');
                // Restore trip selection to current filter
                restoreFormTripSelects();
                showToast('Toll expense recorded!');
            } else {
                const errText = await res.text();
                console.error('Server error saving toll:', errText);
                showToast('Failed to save toll entry. Check console.', true);
            }
        } catch (err) {
            console.error('Error saving toll entry:', err);
            showToast('Failed to save toll entry.', true);
        }
    });

    // Fuel Form Submit
    fuelForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const amountInput = document.getElementById('fuel-amount');
        const locationInput = document.getElementById('fuel-location');
        const litersInput = document.getElementById('fuel-liters');
        const noteInput = document.getElementById('fuel-note');
        const tripVal = fuelTripSelect.value;

        const payload = {
            amount: parseFloat(amountInput.value),
            location: locationInput.value.trim(),
            liters: parseFloat(litersInput.value),
            note: noteInput.value.trim() || null,
            entryTime: currentEntryTime(),
            trip: tripVal === 'none' ? null : { id: parseInt(tripVal) }
        };

        try {
            const res = await fetch(FUEL_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const saved = await res.json();
                fuelEntries.unshift(saved);
                updateUI();
                fuelForm.reset();
                clearLocationStatus('fuel-location-status');
                restoreFormTripSelects();
                showToast('Fuel purchase recorded!');
            } else {
                const errText = await res.text();
                console.error('Server error saving fuel:', errText);
                showToast('Failed to save fuel entry. Check console.', true);
            }
        } catch (err) {
            console.error('Error saving fuel entry:', err);
            showToast('Failed to save fuel entry.', true);
        }
    });

    // Accommodation Form Submit
    accommodationForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const amountInput = document.getElementById('accommodation-amount');
        const nameInput = document.getElementById('accommodation-name');
        const tripVal = accommodationTripSelect.value;

        const payload = {
            amount: parseFloat(amountInput.value),
            name: nameInput.value.trim() || null,
            location: document.getElementById('accommodation-location').value.trim() || null,
            note: document.getElementById('accommodation-note').value.trim() || null,
            entryTime: currentEntryTime(),
            trip: tripVal === 'none' ? null : { id: parseInt(tripVal) }
        };

        try {
            const res = await fetch(ACCOMMODATION_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const saved = await res.json();
                accommodationEntries.unshift(saved);
                updateUI();
                accommodationForm.reset();
                clearLocationStatus('accommodation-location-status');
                restoreFormTripSelects();
                showToast('Accommodation recorded!');
            } else {
                const errText = await res.text();
                console.error('Server error saving accommodation:', errText);
                showToast('Failed to save accommodation. Check console.', true);
            }
        } catch (err) {
            console.error('Error saving accommodation entry:', err);
            showToast('Failed to save accommodation entry.', true);
        }
    });

    // Food Form Submit
    foodForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const amountInput = document.getElementById('food-amount');
        const nameInput = document.getElementById('food-name');
        const tripVal = foodTripSelect.value;

        const payload = {
            amount: parseFloat(amountInput.value),
            name: nameInput.value.trim() || null,
            location: document.getElementById('food-location').value.trim() || null,
            note: document.getElementById('food-note').value.trim() || null,
            entryTime: currentEntryTime(),
            trip: tripVal === 'none' ? null : { id: parseInt(tripVal) }
        };

        try {
            const res = await fetch(FOOD_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const saved = await res.json();
                foodEntries.unshift(saved);
                updateUI();
                foodForm.reset();
                clearLocationStatus('food-location-status');
                restoreFormTripSelects();
                showToast('Food expense recorded!');
            } else {
                const errText = await res.text();
                console.error('Server error saving food:', errText);
                showToast('Failed to save food entry. Check console.', true);
            }
        } catch (err) {
            console.error('Error saving food entry:', err);
            showToast('Failed to save food entry.', true);
        }
    });

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            applyTheme(currentTheme === 'light' ? 'dark' : 'light');
        });
    }
}

async function fillCurrentLocation(button) {
    const input = document.getElementById(button.dataset.target);
    const status = document.getElementById(button.dataset.status);
    const label = button.querySelector('span');
    if (!input || !status || !label) {
        console.error('Location autofill control is missing its input, status, or label.');
        return;
    }

    const originalLabel = label.textContent;
    button.disabled = true;
    label.textContent = 'Getting location...';
    status.textContent = 'Waiting for device location permission...';

    try {
        if (!window.isSecureContext) {
            throw new Error('Location access requires HTTPS or localhost.');
        }
        if (!navigator.geolocation) {
            throw new Error('This browser does not support device location.');
        }

        const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: false,
                maximumAge: 60_000,
                timeout: 10_000
            });
        }).catch((error) => {
            const messages = {
                1: 'Location permission was denied. You can enter the location manually.',
                2: 'Your device could not determine its location.',
                3: 'Getting device location timed out. Please try again.'
            };
            throw new Error(messages[error.code] || 'Could not get device location.');
        });

        status.textContent = 'Finding a nearby place name...';
        const response = await fetch(LOCATION_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            })
        });
        const result = await response.json().catch(() => {
            throw new Error('Could not read the location service response.');
        });
        if (!response.ok) {
            const messages = {
                404: 'No nearby place name was found. You can enter the location manually.',
                429: 'Please wait a moment before requesting another location.',
                502: 'The place-name service is temporarily unavailable.'
            };
            throw new Error(result.error || messages[response.status] || 'Could not find a nearby place name.');
        }
        if (!result.location) {
            throw new Error('The location service returned no place name.');
        }

        input.value = result.location;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        status.textContent = 'Location filled. You can edit it.';
    } catch (error) {
        console.error('Location autofill failed:', error);
        status.textContent = error instanceof Error ? error.message : 'Could not fill the location.';
    } finally {
        label.textContent = originalLabel;
        button.disabled = false;
    }
}

function clearLocationStatus(statusId) {
    document.getElementById(statusId).textContent = '';
}

// Restore all trip selects in forms to match the current active filter
function restoreFormTripSelects() {
    if (currentTripFilter !== 'all' && currentTripFilter !== 'none') {
        tollTripSelect.value = currentTripFilter;
        fuelTripSelect.value = currentTripFilter;
        accommodationTripSelect.value = currentTripFilter;
        foodTripSelect.value = currentTripFilter;
    } else {
        tollTripSelect.value = 'none';
        fuelTripSelect.value = 'none';
        accommodationTripSelect.value = 'none';
        foodTripSelect.value = 'none';
    }
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────

const editModal     = document.getElementById('edit-modal');
const editModalForm = document.getElementById('edit-modal-form');

function openEditModal(type, id) {
    let entry;
    if (type === 'toll')          entry = tollEntries.find(e => e.id === id);
    else if (type === 'fuel')     entry = fuelEntries.find(e => e.id === id);
    else if (type === 'accommodation') entry = accommodationEntries.find(e => e.id === id);
    else if (type === 'food')     entry = foodEntries.find(e => e.id === id);
    if (!entry) return;

    // Populate hidden fields
    document.getElementById('edit-entry-id').value   = id;
    document.getElementById('edit-entry-type').value = type;

    // Reset all optional groups
    document.getElementById('edit-group-location').classList.add('hidden');
    document.getElementById('edit-group-toll-type').classList.add('hidden');
    document.getElementById('edit-group-liters').classList.add('hidden');
    document.getElementById('edit-group-name').classList.add('hidden');
    document.getElementById('edit-location').required = false;
    document.getElementById('edit-liters').required   = false;
    document.getElementById('edit-location-status').textContent = '';

    // Common: amount + note + trip
    document.getElementById('edit-amount').value = entry.amount;
    document.getElementById('edit-note').value   = entry.note || '';

    // Populate trip select then set value
    const editTripSelect = document.getElementById('edit-trip');
    editTripSelect.value = entry.trip ? entry.trip.id : 'none';

    // Set modal title & type-specific fields
    if (type === 'toll') {
        document.getElementById('edit-modal-title').textContent = 'Edit Toll Entry';
        document.getElementById('edit-group-location').classList.remove('hidden');
        document.getElementById('edit-group-toll-type').classList.remove('hidden');
        document.getElementById('edit-location-label').textContent = 'Toll Plaza Location';
        document.getElementById('edit-location').value   = entry.location;
        document.getElementById('edit-location').required = true;
        const tollTypeVal = entry.tollType || 'National';
        document.querySelector(`input[name="edit-toll-type"][value="${tollTypeVal}"]`).checked = true;
    } else if (type === 'fuel') {
        document.getElementById('edit-modal-title').textContent = 'Edit Fuel Entry';
        document.getElementById('edit-group-location').classList.remove('hidden');
        document.getElementById('edit-group-liters').classList.remove('hidden');
        document.getElementById('edit-location-label').textContent = 'Fuel Station / Location';
        document.getElementById('edit-location').value   = entry.location;
        document.getElementById('edit-location').required = true;
        document.getElementById('edit-liters').value     = entry.liters;
        document.getElementById('edit-liters').required  = true;
    } else if (type === 'accommodation') {
        document.getElementById('edit-modal-title').textContent = 'Edit Accommodation';
        document.getElementById('edit-group-name').classList.remove('hidden');
        document.getElementById('edit-group-location').classList.remove('hidden');
        document.getElementById('edit-location-label').textContent = 'Location (Optional)';
        document.getElementById('edit-location').value = entry.location || '';
        document.getElementById('edit-name-label').textContent = 'Hotel / Place (Optional)';
        document.getElementById('edit-name').value = entry.name || '';
    } else if (type === 'food') {
        document.getElementById('edit-modal-title').textContent = 'Edit Food Entry';
        document.getElementById('edit-group-name').classList.remove('hidden');
        document.getElementById('edit-group-location').classList.remove('hidden');
        document.getElementById('edit-location-label').textContent = 'Location (Optional)';
        document.getElementById('edit-location').value = entry.location || '';
        document.getElementById('edit-name-label').textContent = 'Restaurant / Dish (Optional)';
        document.getElementById('edit-name').value = entry.name || '';
    }

    editModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closeEditModal() {
    editModal.classList.add('hidden');
    document.body.style.overflow = '';
    editModalForm.reset();
}

// Wire modal close buttons
document.getElementById('edit-modal-close')?.addEventListener('click', closeEditModal);
document.getElementById('btn-cancel-edit')?.addEventListener('click', closeEditModal);
editModal?.addEventListener('click', (e) => { if (e.target === editModal) closeEditModal(); });

// Wire edit form submit — we never send entryTime so the backend preserves it
editModalForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id   = parseInt(document.getElementById('edit-entry-id').value);
    const type = document.getElementById('edit-entry-type').value;

    const editTripSelect = document.getElementById('edit-trip');
    const tripVal = editTripSelect ? editTripSelect.value : 'none';

    const payload = {
        amount: parseFloat(document.getElementById('edit-amount').value),
        note:   document.getElementById('edit-note').value.trim() || null,
        trip:   tripVal === 'none' ? null : { id: parseInt(tripVal) }
    };

    if (type === 'toll') {
        payload.location = document.getElementById('edit-location').value.trim();
        payload.tollType = document.querySelector('input[name="edit-toll-type"]:checked')?.value || 'National';
    } else if (type === 'fuel') {
        payload.location = document.getElementById('edit-location').value.trim();
        payload.liters   = parseFloat(document.getElementById('edit-liters').value);
    } else if (type === 'accommodation' || type === 'food') {
        payload.name = document.getElementById('edit-name').value.trim() || null;
        payload.location = document.getElementById('edit-location').value.trim() || null;
    }

    const apiMap = {
        toll: TOLL_API, fuel: FUEL_API,
        accommodation: ACCOMMODATION_API, food: FOOD_API
    };
    const api = apiMap[type];

    try {
        const res = await fetch(`${api}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            const updated = await res.json();
            if (type === 'toll') {
                const idx = tollEntries.findIndex(e => e.id === id);
                if (idx !== -1) tollEntries[idx] = updated;
            } else if (type === 'fuel') {
                const idx = fuelEntries.findIndex(e => e.id === id);
                if (idx !== -1) fuelEntries[idx] = updated;
            } else if (type === 'accommodation') {
                const idx = accommodationEntries.findIndex(e => e.id === id);
                if (idx !== -1) accommodationEntries[idx] = updated;
            } else if (type === 'food') {
                const idx = foodEntries.findIndex(e => e.id === id);
                if (idx !== -1) foodEntries[idx] = updated;
            }
            closeEditModal();
            updateUI();
            showToast('Entry updated!');
        } else {
            const errText = await res.text();
            console.error('Edit failed:', errText);
            showToast('Failed to update entry.', true);
        }
    } catch (err) {
        console.error('Error updating entry:', err);
        showToast('Failed to update entry.', true);
    }
});

// Delete Toll Entry Action
async function deleteToll(id) {
    if (!confirm('Are you sure you want to delete this toll entry?')) return;

    try {
        const res = await fetch(`${TOLL_API}/${id}`, {
            method: 'DELETE'
        });

        if (res.ok) {
            tollEntries = tollEntries.filter(item => item.id !== id);
            updateUI();
            showToast('Toll entry deleted.', false);
        } else {
            throw new Error('Delete failed');
        }
    } catch (err) {
        console.error('Error deleting toll:', err);
        showToast('Failed to delete entry.', true);
    }
}

// Delete Fuel Entry Action
async function deleteFuel(id) {
    if (!confirm('Are you sure you want to delete this fuel entry?')) return;

    try {
        const res = await fetch(`${FUEL_API}/${id}`, {
            method: 'DELETE'
        });

        if (res.ok) {
            fuelEntries = fuelEntries.filter(item => item.id !== id);
            updateUI();
            showToast('Fuel entry deleted.', false);
        } else {
            throw new Error('Delete failed');
        }
    } catch (err) {
        console.error('Error deleting fuel:', err);
        showToast('Failed to delete entry.', true);
    }
}

async function deleteAccommodation(id) {
    if (!confirm('Are you sure you want to delete this accommodation entry?')) return;

    try {
        const res = await fetch(`${ACCOMMODATION_API}/${id}`, {
            method: 'DELETE'
        });

        if (res.ok) {
            accommodationEntries = accommodationEntries.filter(item => item.id !== id);
            updateUI();
            showToast('Accommodation entry deleted.', false);
        } else {
            throw new Error('Delete failed');
        }
    } catch (err) {
        console.error('Error deleting accommodation:', err);
        showToast('Failed to delete entry.', true);
    }
}

async function deleteFood(id) {
    if (!confirm('Are you sure you want to delete this food entry?')) return;

    try {
        const res = await fetch(`${FOOD_API}/${id}`, {
            method: 'DELETE'
        });

        if (res.ok) {
            foodEntries = foodEntries.filter(item => item.id !== id);
            updateUI();
            showToast('Food entry deleted.', false);
        } else {
            throw new Error('Delete failed');
        }
    } catch (err) {
        console.error('Error deleting food:', err);
        showToast('Failed to delete entry.', true);
    }
}

async function deleteCustomField(fieldId) {
    const tripId = getSelectedTripId();
    if (!tripId || !confirm('Delete this custom field and all its entries?')) return;

    try {
        const res = await fetch(`${TRIP_API}/${tripId}/custom-fields/${fieldId}`, { method: 'DELETE' });
        if (res.ok) {
            tripCustomFields = tripCustomFields.filter(f => f.id !== fieldId);
            customExpenseEntries = customExpenseEntries.filter(e => !e.customField || e.customField.id !== fieldId);
            renderCustomFieldsList();
            updateCustomExpenseFieldSelect();
            updateUI();
            showToast('Custom field deleted.');
        } else {
            throw new Error('Delete failed');
        }
    } catch (err) {
        console.error('Error deleting custom field:', err);
        showToast('Failed to delete custom field.', true);
    }
}

async function deleteCustomExpense(id) {
    if (!confirm('Are you sure you want to delete this custom entry?')) return;

    try {
        const res = await fetch(`${CUSTOM_EXPENSE_API}/${id}`, { method: 'DELETE' });
        if (res.ok) {
            customExpenseEntries = customExpenseEntries.filter(item => item.id !== id);
            updateUI();
            showToast('Custom entry deleted.');
        } else {
            throw new Error('Delete failed');
        }
    } catch (err) {
        console.error('Error deleting custom entry:', err);
        showToast('Failed to delete entry.', true);
    }
}

// Helpers
function formatCurrency(val) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2
    }).format(val);
}

function formatDateTime(dateStr) {
    if (!dateStr) return '';
    let normalized = dateStr;
    if (dateStr.includes('T') && !dateStr.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(dateStr)) {
        normalized = `${dateStr}+05:30`;
    }
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return dateStr;
    const datePart = d.toLocaleDateString('en-IN', {
        month: 'short', day: 'numeric', year: 'numeric', timeZone: APP_TIMEZONE
    });
    const timePart = d.toLocaleTimeString('en-IN', {
        hour: '2-digit', minute: '2-digit', hour12: true, timeZone: APP_TIMEZONE
    });
    return `${datePart} • ${timePart}`;
}

function showToast(message, isError = false) {
    toastEl.textContent = message;
    toastEl.className = 'toast-notification show';
    
    if (isError) {
        toastEl.classList.add('error');
    }

    setTimeout(() => {
        toastEl.classList.remove('show');
    }, 3000);
}

function escapeHTML(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
