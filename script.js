// Global Variables
let customers = [];
let materials = [];
let payments = [];
let currentCustomerId = null;
let charts = {};

// Bootstrap Modal Instances
let customerDetailsModal, addCustomerModal, addMaterialModal, addPaymentModal;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeModals();
    loadData();
    initializeEventListeners();
    updateDashboard();
    updateCustomersTable();
    updateRecentTables();
    initializeCharts();
    populateCustomerSelects();
    setDefaultDates();
});

// Initialize Bootstrap Modals
function initializeModals() {
    customerDetailsModal = new bootstrap.Modal(document.getElementById('customerDetailsModal'));
    addCustomerModal = new bootstrap.Modal(document.getElementById('addCustomerModal'));
    addMaterialModal = new bootstrap.Modal(document.getElementById('addMaterialModal'));
    addPaymentModal = new bootstrap.Modal(document.getElementById('addPaymentModal'));
}

// Load data from localStorage
function loadData() {
    customers = JSON.parse(localStorage.getItem('customers')) || [];
    materials = JSON.parse(localStorage.getItem('materials')) || [];
    payments = JSON.parse(localStorage.getItem('payments')) || [];
}

// Save data to localStorage
function saveData() {
    localStorage.setItem('customers', JSON.stringify(customers));
    localStorage.setItem('materials', JSON.stringify(materials));
    localStorage.setItem('payments', JSON.stringify(payments));
}

// Initialize Event Listeners
function initializeEventListeners() {
    // Sidebar navigation
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', function() {
            document.querySelectorAll('.menu-item').forEach(i => i.classList.remove('active'));
            this.classList.add('active');
            const page = this.dataset.page;
            showPage(page);
        });
    });

    // Mobile menu toggle
    document.getElementById('menuToggle').addEventListener('click', function() {
        document.getElementById('sidebar').classList.toggle('active');
    });

    // Global search
    document.getElementById('globalSearch').addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        filterCustomers(searchTerm);
    });

    // Customer filter
    document.getElementById('customerFilter')?.addEventListener('change', function() {
        filterCustomersByStatus(this.value);
    });

    // Revenue chart period change
    document.getElementById('revenueChartPeriod')?.addEventListener('change', function() {
        updateRevenueChart(this.value);
    });

    // Customer tabs
    document.querySelectorAll('[data-tab]').forEach(tab => {
        tab.addEventListener('click', function(e) {
            e.preventDefault();
            const tabName = this.dataset.tab;
            showCustomerTab(tabName);
        });
    });
}

// Show different pages
function showPage(page) {
    document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
    document.getElementById(`${page}-page`).style.display = 'block';
    
    if (page === 'dashboard') {
        updateDashboard();
    } else if (page === 'customers') {
        updateCustomersTable();
    } else if (page === 'monthly-report') {
        generateMonthlyReport();
    } else if (page === 'reports') {
        generateAdvancedReport();
    }
}

// Show Customer Tab
function showCustomerTab(tabName) {
    document.querySelectorAll('.tab-pane').forEach(tab => tab.style.display = 'none');
    document.getElementById(`customer${tabName.charAt(0).toUpperCase() + tabName.slice(1)}Tab`).style.display = 'block';
    
    document.querySelectorAll('[data-tab]').forEach(tab => tab.classList.remove('active'));
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

// Set default dates
function setDefaultDates() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('materialDate').value = today;
    document.getElementById('paymentDate').value = today;
}

// Calculate Total Price from meters and price per meter
function calculateTotalPrice() {
    const meters = parseFloat(document.getElementById('customerMeters').value) || 0;
    const pricePerMeter = parseFloat(document.getElementById('pricePerMeter').value) || 0;
    const total = meters * pricePerMeter;
    if (total > 0) {
        document.getElementById('agreedTotal').value = total;
    }
}

// Calculate Material Total
function calculateMaterialTotal() {
    const quantity = parseFloat(document.getElementById('materialQuantity').value) || 0;
    const unitPrice = parseFloat(document.getElementById('materialUnitPrice').value) || 0;
    const total = quantity * unitPrice;
    document.getElementById('materialTotalCost').value = total;
}

// Save Customer
function saveCustomer() {
    const customer = {
        id: Date.now().toString(),
        name: document.getElementById('customerName').value,
        phone: document.getElementById('customerPhone').value,
        address: document.getElementById('customerAddress').value,
        meters: parseFloat(document.getElementById('customerMeters').value) || 0,
        pricePerMeter: parseFloat(document.getElementById('pricePerMeter').value) || 0,
        agreedTotal: parseFloat(document.getElementById('agreedTotal').value) || 0,
        paidAmount: parseFloat(document.getElementById('paidAmount').value) || 0,
        notes: document.getElementById('customerNotes').value,
        createdAt: new Date().toISOString()
    };

    if (!customer.name || !customer.phone || customer.agreedTotal <= 0) {
        showToast('خطأ', 'يرجى ملء جميع الحقول المطلوبة', 'error');
        return;
    }

    customers.push(customer);
    saveData();
    
    // Add initial payment if paidAmount > 0
    if (customer.paidAmount > 0) {
        const payment = {
            id: Date.now().toString() + '-payment',
            customerId: customer.id,
            amount: customer.paidAmount,
            method: 'نقدي',
            notes: 'دفعة أولى',
            date: new Date().toISOString().split('T')[0]
        };
        payments.push(payment);
    }

    addCustomerModal.hide();
    document.getElementById('addCustomerForm').reset();
    showToast('نجاح', 'تم إضافة العميل بنجاح', 'success');
    
    updateDashboard();
    updateCustomersTable();
    updateRecentTables();
    populateCustomerSelects();
}

// Save Material
function saveMaterial() {
    const material = {
        id: Date.now().toString(),
        customerId: document.getElementById('materialCustomerId').value,
        itemName: document.getElementById('materialName').value,
        quantity: parseFloat(document.getElementById('materialQuantity').value) || 0,
        unit: document.getElementById('materialUnit').value,
        unitPrice: parseFloat(document.getElementById('materialUnitPrice').value) || 0,
        totalCost: parseFloat(document.getElementById('materialTotalCost').value) || 0,
        supplier: document.getElementById('materialSupplier').value,
        notes: document.getElementById('materialNotes').value,
        date: document.getElementById('materialDate').value || new Date().toISOString().split('T')[0]
    };

    if (!material.customerId || !material.itemName || material.quantity <= 0 || material.unitPrice <= 0) {
        showToast('خطأ', 'يرجى ملء جميع الحقول المطلوبة', 'error');
        return;
    }

    materials.push(material);
    saveData();
    
    addMaterialModal.hide();
    document.getElementById('addMaterialForm').reset();
    setDefaultDates();
    showToast('نجاح', 'تم إضافة المادة بنجاح', 'success');
    
    updateDashboard();
    updateRecentTables();
    
    if (currentCustomerId) {
        showCustomerDetails(currentCustomerId);
    }
}

// Save Payment
function savePayment() {
    const payment = {
        id: Date.now().toString(),
        customerId: document.getElementById('paymentCustomerId').value,
        amount: parseFloat(document.getElementById('paymentAmount').value) || 0,
        method: document.getElementById('paymentMethod').value,
        notes: document.getElementById('paymentNotes').value,
        date: document.getElementById('paymentDate').value || new Date().toISOString().split('T')[0]
    };

    if (!payment.customerId || payment.amount <= 0) {
        showToast('خطأ', 'يرجى إدخال المبلغ واختيار العميل', 'error');
        return;
    }

    payments.push(payment);
    
    // Update customer paid amount
    const customer = customers.find(c => c.id === payment.customerId);
    if (customer) {
        customer.paidAmount = (customer.paidAmount || 0) + payment.amount;
    }
    
    saveData();
    
    addPaymentModal.hide();
    document.getElementById('addPaymentForm').reset();
    setDefaultDates();
    showToast('نجاح', 'تم إضافة الدفعة بنجاح', 'success');
    
    updateDashboard();
    
    if (currentCustomerId) {
        showCustomerDetails(currentCustomerId);
    }
}

// Show Customer Details
function showCustomerDetails(customerId) {
    currentCustomerId = customerId;
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return;

    // Calculate customer totals
    const customerMaterials = materials.filter(m => m.customerId === customerId);
    const customerPayments = payments.filter(p => p.customerId === customerId);
    
    const totalMaterialsCost = customerMaterials.reduce((sum, m) => sum + (m.totalCost || 0), 0);
    const totalPaid = customerPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const remaining = customer.agreedTotal - totalPaid;
    const profit = customer.agreedTotal - totalMaterialsCost;

    // Update customer info
    document.getElementById('detailCustomerName').textContent = customer.name;
    document.getElementById('detailCustomerPhone').textContent = customer.phone;
    document.getElementById('detailCustomerAddress').textContent = customer.address || '---';
    document.getElementById('detailCustomerMeters').textContent = customer.meters || 0;
    document.getElementById('detailCustomerDate').textContent = new Date(customer.createdAt).toLocaleDateString('ar-EG');
    
    document.getElementById('detailAgreedTotal').textContent = customer.agreedTotal.toLocaleString();
    document.getElementById('detailPaidAmount').textContent = totalPaid.toLocaleString();
    document.getElementById('detailRemaining').textContent = remaining.toLocaleString();
    document.getElementById('detailMaterialsCost').textContent = totalMaterialsCost.toLocaleString();
    document.getElementById('detailProfit').textContent = profit.toLocaleString();
    
    // Set status badge
    const statusBadge = document.getElementById('detailStatus');
    let status = 'نشط';
    let statusClass = 'status-partial';
    
    if (remaining <= 0) {
        status = 'مدفوع بالكامل';
        statusClass = 'status-paid';
    } else if (totalPaid === 0) {
        status = 'غير مدفوع';
        statusClass = 'status-pending';
    }
    
    statusBadge.textContent = status;
    statusBadge.className = `status-badge ${statusClass}`;

    // Update materials table
    updateCustomerMaterialsTable(customerId);
    
    // Update payments table
    updateCustomerPaymentsTable(customerId);
    
    // Set notes
    document.getElementById('customerNotes').value = customer.notes || '';

    customerDetailsModal.show();
}

// Update Customer Materials Table
function updateCustomerMaterialsTable(customerId) {
    const customerMaterials = materials.filter(m => m.customerId === customerId);
    const tbody = document.getElementById('customerMaterialsTable');
    
    if (customerMaterials.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">لا يوجد مواد</td></tr>';
        return;
    }

    tbody.innerHTML = customerMaterials.map(material => `
        <tr>
            <td>${material.itemName}</td>
            <td>${material.quantity} ${material.unit || ''}</td>
            <td>${material.unitPrice.toLocaleString()} ر.س</td>
            <td>${material.totalCost.toLocaleString()} ر.س</td>
            <td>${new Date(material.date).toLocaleDateString('ar-EG')}</td>
            <td>${material.supplier || '---'}</td>
            <td>
                <button class="action-btn edit" onclick="editMaterial('${material.id}')">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete" onclick="deleteMaterial('${material.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Update Customer Payments Table
function updateCustomerPaymentsTable(customerId) {
    const customerPayments = payments.filter(p => p.customerId === customerId);
    const tbody = document.getElementById('customerPaymentsTable');
    
    if (customerPayments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">لا يوجد مدفوعات</td></tr>';
        return;
    }

    tbody.innerHTML = customerPayments.map(payment => `
        <tr>
            <td>${payment.amount.toLocaleString()} ر.س</td>
            <td>${payment.method}</td>
            <td>${new Date(payment.date).toLocaleDateString('ar-EG')}</td>
            <td>${payment.notes || '---'}</td>
            <td>
                <button class="action-btn delete" onclick="deletePayment('${payment.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Delete Material
function deleteMaterial(materialId) {
    if (confirm('هل أنت متأكد من حذف هذه المادة؟')) {
        materials = materials.filter(m => m.id !== materialId);
        saveData();
        showToast('نجاح', 'تم حذف المادة بنجاح', 'success');
        
        if (currentCustomerId) {
            showCustomerDetails(currentCustomerId);
        }
        updateDashboard();
    }
}

// Delete Payment
function deletePayment(paymentId) {
    if (confirm('هل أنت متأكد من حذف هذه الدفعة؟')) {
        const payment = payments.find(p => p.id === paymentId);
        if (payment) {
            // Update customer paid amount
            const customer = customers.find(c => c.id === payment.customerId);
            if (customer) {
                customer.paidAmount = (customer.paidAmount || 0) - payment.amount;
            }
            
            payments = payments.filter(p => p.id !== paymentId);
            saveData();
            showToast('نجاح', 'تم حذف الدفعة بنجاح', 'success');
            
            if (currentCustomerId) {
                showCustomerDetails(currentCustomerId);
            }
            updateDashboard();
        }
    }
}

// Delete Customer
function deleteCustomer(customerId) {
    if (confirm('هل أنت متأكد من حذف هذا العميل؟ سيتم حذف جميع المواد والمدفوعات المرتبطة به.')) {
        customers = customers.filter(c => c.id !== customerId);
        materials = materials.filter(m => m.customerId !== customerId);
        payments = payments.filter(p => p.customerId !== customerId);
        
        saveData();
        showToast('نجاح', 'تم حذف العميل بنجاح', 'success');
        
        updateCustomersTable();
        updateDashboard();
        populateCustomerSelects();
    }
}

// Save Customer Notes
function saveCustomerNotes() {
    if (currentCustomerId) {
        const customer = customers.find(c => c.id === currentCustomerId);
        if (customer) {
            customer.notes = document.getElementById('customerNotes').value;
            saveData();
            showToast('نجاح', 'تم حفظ الملاحظات', 'success');
        }
    }
}

// Show Add Material Modal for Current Customer
function showAddMaterialModalForCurrentCustomer() {
    if (currentCustomerId) {
        document.getElementById('materialCustomerId').value = currentCustomerId;
        addMaterialModal.show();
    }
}

// Show Add Payment Modal for Current Customer
function showAddPaymentModalForCurrentCustomer() {
    if (currentCustomerId) {
        document.getElementById('paymentCustomerId').value = currentCustomerId;
        addPaymentModal.show();
    }
}

// Show Add Customer Modal
function showAddCustomerModal() {
    document.getElementById('addCustomerForm').reset();
    addCustomerModal.show();
}

// Show Add Material Modal
function showAddMaterialModal() {
    document.getElementById('addMaterialForm').reset();
    setDefaultDates();
    addMaterialModal.show();
}

// Show Add Payment Modal
function showAddPaymentModal() {
    document.getElementById('addPaymentForm').reset();
    setDefaultDates();
    addPaymentModal.show();
}

// Populate Customer Selects
function populateCustomerSelects() {
    const customerSelects = ['materialCustomerId', 'paymentCustomerId'];
    
    customerSelects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (select) {
            select.innerHTML = '<option value="">اختر العميل</option>' +
                customers.map(c => `<option value="${c.id}">${c.name} - ${c.phone}</option>`).join('');
        }
    });
}

// Update Dashboard
function updateDashboard() {
    // Calculate totals
    const totalCustomers = customers.length;
    const totalRevenue = customers.reduce((sum, c) => sum + (c.agreedTotal || 0), 0);
    const totalPayments = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalMaterialsCost = materials.reduce((sum, m) => sum + (m.totalCost || 0), 0);
    const totalProfit = totalRevenue - totalMaterialsCost;

    // Update stat cards
    document.getElementById('totalCustomers').textContent = totalCustomers;
    document.getElementById('totalRevenue').textContent = totalRevenue.toLocaleString() + ' ر.س';
    document.getElementById('totalPayments').textContent = totalPayments.toLocaleString() + ' ر.س';
    document.getElementById('totalProfit').textContent = totalProfit.toLocaleString() + ' ر.س';

    // Update charts
    updateRevenueChart(6);
    updateCustomersPieChart();
}

// Update Recent Tables
function updateRecentTables() {
    // Recent customers
    const recentCustomers = [...customers].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
    const recentCustomersTbody = document.getElementById('recentCustomersTable');
    
    if (recentCustomers.length === 0) {
        recentCustomersTbody.innerHTML = '<tr><td colspan="5" class="text-center">لا يوجد عملاء</td></tr>';
    } else {
        recentCustomersTbody.innerHTML = recentCustomers.map(c => {
            const customerPayments = payments.filter(p => p.customerId === c.id);
            const totalPaid = customerPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
            const remaining = c.agreedTotal - totalPaid;
            
            let status = 'نشط';
            let statusClass = 'status-partial';
            if (remaining <= 0) {
                status = 'مدفوع بالكامل';
                statusClass = 'status-paid';
            } else if (totalPaid === 0) {
                status = 'غير مدفوع';
                statusClass = 'status-pending';
            }
            
            return `
                <tr>
                    <td>${c.name}</td>
                    <td>${c.phone}</td>
                    <td>${remaining.toLocaleString()} ر.س</td>
                    <td><span class="status-badge ${statusClass}">${status}</span></td>
                    <td>
                        <button class="action-btn view" onclick="showCustomerDetails('${c.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn edit" onclick="editCustomer('${c.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // Recent materials
    const recentMaterials = [...materials].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
    const recentMaterialsTbody = document.getElementById('recentMaterialsTable');
    
    if (recentMaterials.length === 0) {
        recentMaterialsTbody.innerHTML = '<tr><td colspan="5" class="text-center">لا يوجد مواد</td></tr>';
    } else {
        recentMaterialsTbody.innerHTML = recentMaterials.map(m => {
            const customer = customers.find(c => c.id === m.customerId);
            return `
                <tr>
                    <td>${m.itemName}</td>
                    <td>${customer ? customer.name : '---'}</td>
                    <td>${(m.totalCost || 0).toLocaleString()} ر.س</td>
                    <td>${new Date(m.date).toLocaleDateString('ar-EG')}</td>
                    <td>
                        <button class="action-btn view" onclick="showCustomerDetails('${m.customerId}')">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }
}

// Update Customers Table
function updateCustomersTable() {
    const tbody = document.getElementById('customersTable');
    
    if (customers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-center">لا يوجد عملاء</td></tr>';
        return;
    }

    tbody.innerHTML = customers.map(c => {
        const customerMaterials = materials.filter(m => m.customerId === c.id);
        const customerPayments = payments.filter(p => p.customerId === c.id);
        
        const totalMaterialsCost = customerMaterials.reduce((sum, m) => sum + (m.totalCost || 0), 0);
        const totalPaid = customerPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
        const remaining = c.agreedTotal - totalPaid;
        const profit = c.agreedTotal - totalMaterialsCost;
        
        let status = 'نشط';
        let statusClass = 'status-partial';
        if (remaining <= 0) {
            status = 'مدفوع بالكامل';
            statusClass = 'status-paid';
        } else if (totalPaid === 0) {
            status = 'غير مدفوع';
            statusClass = 'status-pending';
        }
        
        return `
            <tr>
                <td>${c.name}</td>
                <td>${c.phone}</td>
                <td>${c.meters || 0} م²</td>
                <td>${(c.agreedTotal || 0).toLocaleString()} ر.س</td>
                <td>${totalPaid.toLocaleString()} ر.س</td>
                <td>${remaining.toLocaleString()} ر.س</td>
                <td>${totalMaterialsCost.toLocaleString()} ر.س</td>
                <td>${profit.toLocaleString()} ر.س</td>
                <td><span class="status-badge ${statusClass}">${status}</span></td>
                <td>
                    <button class="action-btn view" onclick="showCustomerDetails('${c.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="editCustomer('${c.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteCustomer('${c.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Filter Customers
function filterCustomers(searchTerm) {
    const filteredCustomers = customers.filter(c => 
        c.name.toLowerCase().includes(searchTerm) || 
        c.phone.includes(searchTerm)
    );
    
    const tbody = document.getElementById('customersTable');
    
    if (filteredCustomers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-center">لا توجد نتائج</td></tr>';
        return;
    }

    tbody.innerHTML = filteredCustomers.map(c => {
        const customerMaterials = materials.filter(m => m.customerId === c.id);
        const customerPayments = payments.filter(p => p.customerId === c.id);
        
        const totalMaterialsCost = customerMaterials.reduce((sum, m) => sum + (m.totalCost || 0), 0);
        const totalPaid = customerPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
        const remaining = c.agreedTotal - totalPaid;
        const profit = c.agreedTotal - totalMaterialsCost;
        
        return `
            <tr>
                <td>${c.name}</td>
                <td>${c.phone}</td>
                <td>${c.meters || 0} م²</td>
                <td>${(c.agreedTotal || 0).toLocaleString()} ر.س</td>
                <td>${totalPaid.toLocaleString()} ر.س</td>
                <td>${remaining.toLocaleString()} ر.س</td>
                <td>${totalMaterialsCost.toLocaleString()} ر.س</td>
                <td>${profit.toLocaleString()} ر.س</td>
                <td>${getStatusBadge(c, totalPaid)}</td>
                <td>
                    <button class="action-btn view" onclick="showCustomerDetails('${c.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="editCustomer('${c.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteCustomer('${c.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Filter Customers by Status
function filterCustomersByStatus(status) {
    let filtered = customers;
    
    if (status !== 'all') {
        filtered = customers.filter(c => {
            const customerPayments = payments.filter(p => p.customerId === c.id);
            const totalPaid = customerPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
            const remaining = c.agreedTotal - totalPaid;
            
            if (status === 'active') return remaining > 0;
            if (status === 'paid') return remaining <= 0;
            if (status === 'remaining') return remaining > 0 && totalPaid > 0;
            return true;
        });
    }
    
    const tbody = document.getElementById('customersTable');
    
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-center">لا توجد نتائج</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(c => {
        const customerMaterials = materials.filter(m => m.customerId === c.id);
        const customerPayments = payments.filter(p => p.customerId === c.id);
        
        const totalMaterialsCost = customerMaterials.reduce((sum, m) => sum + (m.totalCost || 0), 0);
        const totalPaid = customerPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
        const remaining = c.agreedTotal - totalPaid;
        const profit = c.agreedTotal - totalMaterialsCost;
        
        return `
            <tr>
                <td>${c.name}</td>
                <td>${c.phone}</td>
                <td>${c.meters || 0} م²</td>
                <td>${(c.agreedTotal || 0).toLocaleString()} ر.س</td>
                <td>${totalPaid.toLocaleString()} ر.س</td>
                <td>${remaining.toLocaleString()} ر.س</td>
                <td>${totalMaterialsCost.toLocaleString()} ر.س</td>
                <td>${profit.toLocaleString()} ر.س</td>
                <td>${getStatusBadge(c, totalPaid)}</td>
                <td>
                    <button class="action-btn view" onclick="showCustomerDetails('${c.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="editCustomer('${c.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteCustomer('${c.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Get Status Badge HTML
function getStatusBadge(customer, totalPaid) {
    const remaining = customer.agreedTotal - totalPaid;
    
    if (remaining <= 0) {
        return '<span class="status-badge status-paid">مدفوع بالكامل</span>';
    } else if (totalPaid === 0) {
        return '<span class="status-badge status-pending">غير مدفوع</span>';
    } else {
        return '<span class="status-badge status-partial">مدفوع جزئياً</span>';
    }
}

// Initialize Charts
function initializeCharts() {
    // Revenue Chart
    const revenueOptions = {
        chart: {
            type: 'area',
            height: 350,
            fontFamily: 'Cairo, sans-serif',
            toolbar: {
                show: false
            }
        },
        series: [{
            name: 'الإيرادات',
            data: [30, 40, 45, 50, 49, 60]
        }, {
            name: 'الأرباح',
            data: [20, 30, 35, 40, 38, 45]
        }],
        xaxis: {
            categories: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو'],
            labels: {
                style: {
                    fontFamily: 'Cairo, sans-serif'
                }
            }
        },
        yaxis: {
            labels: {
                formatter: function(value) {
                    return value + ' ر.س';
                }
            }
        },
        tooltip: {
            y: {
                formatter: function(value) {
                    return value + ' ر.س';
                }
            }
        },
        colors: ['#4361ee', '#10b981'],
        dataLabels: {
            enabled: false
        },
        stroke: {
            curve: 'smooth',
            width: 3
        },
        fill: {
            type: 'gradient',
            gradient: {
                shadeIntensity: 1,
                opacityFrom: 0.7,
                opacityTo: 0.2
            }
        }
    };

    charts.revenueChart = new ApexCharts(document.querySelector("#revenueChart"), revenueOptions);
    charts.revenueChart.render();

    // Customers Pie Chart
    const pieOptions = {
        chart: {
            type: 'donut',
            height: 350,
            fontFamily: 'Cairo, sans-serif'
        },
        series: [0, 0, 0],
        labels: ['مدفوع بالكامل', 'مدفوع جزئياً', 'غير مدفوع'],
        colors: ['#10b981', '#f59e0b', '#ef4444'],
        legend: {
            position: 'bottom',
            fontFamily: 'Cairo, sans-serif'
        },
        responsive: [{
            breakpoint: 480,
            options: {
                chart: {
                    width: 200
                },
                legend: {
                    position: 'bottom'
                }
            }
        }]
    };

    charts.customersPieChart = new ApexCharts(document.querySelector("#customersPieChart"), pieOptions);
    charts.customersPieChart.render();
}

// Update Revenue Chart
function updateRevenueChart(months) {
    // Generate sample data based on months
    const revenueData = [];
    const profitData = [];
    
    for (let i = 0; i < months; i++) {
        revenueData.push(Math.floor(Math.random() * 50000) + 30000);
        profitData.push(Math.floor(Math.random() * 30000) + 15000);
    }

    charts.revenueChart.updateSeries([{
        name: 'الإيرادات',
        data: revenueData
    }, {
        name: 'الأرباح',
        data: profitData
    }]);
}

// Update Customers Pie Chart
function updateCustomersPieChart() {
    let paid = 0, partial = 0, unpaid = 0;
    
    customers.forEach(customer => {
        const customerPayments = payments.filter(p => p.customerId === customer.id);
        const totalPaid = customerPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
        const remaining = customer.agreedTotal - totalPaid;
        
        if (remaining <= 0) {
            paid++;
        } else if (totalPaid === 0) {
            unpaid++;
        } else {
            partial++;
        }
    });

    charts.customersPieChart.updateSeries([paid, partial, unpaid]);
}

// Generate Monthly Report
function generateMonthlyReport() {
    const month = parseInt(document.getElementById('reportMonth').value);
    const year = parseInt(document.getElementById('reportYear').value);
    
    // Filter data for selected month
    const monthCustomers = customers.filter(c => {
        const date = new Date(c.createdAt);
        return date.getMonth() + 1 === month && date.getFullYear() === year;
    });
    
    const monthPayments = payments.filter(p => {
        const date = new Date(p.date);
        return date.getMonth() + 1 === month && date.getFullYear() === year;
    });
    
    const monthMaterials = materials.filter(m => {
        const date = new Date(m.date);
        return date.getMonth() + 1 === month && date.getFullYear() === year;
    });

    // Calculate totals
    const contractRevenue = monthCustomers.reduce((sum, c) => sum + (c.agreedTotal || 0), 0);
    const cashReceived = monthPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const monthlyCosts = monthMaterials.reduce((sum, m) => sum + (m.totalCost || 0), 0);
    const monthlyProfit = cashReceived - monthlyCosts;

    // Update display
    document.getElementById('monthlyContractRevenue').textContent = contractRevenue.toLocaleString() + ' ر.س';
    document.getElementById('monthlyCashReceived').textContent = cashReceived.toLocaleString() + ' ر.س';
    document.getElementById('monthlyCosts').textContent = monthlyCosts.toLocaleString() + ' ر.س';
    document.getElementById('monthlyProfit').textContent = monthlyProfit.toLocaleString() + ' ر.س';

    // Update customers table
    const tbody = document.getElementById('monthlyCustomersTable');
    
    if (monthCustomers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">لا يوجد عملاء في هذا الشهر</td></tr>';
        return;
    }

    tbody.innerHTML = monthCustomers.map(c => {
        const customerMaterials = materials.filter(m => m.customerId === c.id && 
            new Date(m.date).getMonth() + 1 === month && 
            new Date(m.date).getFullYear() === year);
        
        const customerPayments = payments.filter(p => p.customerId === c.id &&
            new Date(p.date).getMonth() + 1 === month && 
            new Date(p.date).getFullYear() === year);
        
        const materialsCost = customerMaterials.reduce((sum, m) => sum + (m.totalCost || 0), 0);
        const paidAmount = customerPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
        const profit = paidAmount - materialsCost;
        
        return `
            <tr>
                <td>${c.name}</td>
                <td>${(c.agreedTotal || 0).toLocaleString()} ر.س</td>
                <td>${paidAmount.toLocaleString()} ر.س</td>
                <td>${materialsCost.toLocaleString()} ر.س</td>
                <td>${profit.toLocaleString()} ر.س</td>
                <td>${getStatusBadge(c, paidAmount)}</td>
            </tr>
        `;
    }).join('');
}

// Generate Advanced Report
function generateAdvancedReport() {
    const reportType = document.getElementById('advancedReportType').value;
    const tbody = document.querySelector('#advancedReportTable tbody');
    
    if (reportType === 'topProfitable') {
        const customerProfits = customers.map(c => {
            const customerMaterials = materials.filter(m => m.customerId === c.id);
            const totalMaterialsCost = customerMaterials.reduce((sum, m) => sum + (m.totalCost || 0), 0);
            const profit = c.agreedTotal - totalMaterialsCost;
            return { customer: c, profit };
        }).sort((a, b) => b.profit - a.profit).slice(0, 10);
        
        tbody.innerHTML = customerProfits.map(cp => `
            <tr>
                <td>${cp.customer.name}</td>
                <td>${cp.profit.toLocaleString()} ر.س</td>
            </tr>
        `).join('');
        
    } else if (reportType === 'topRemaining') {
        const customerRemaining = customers.map(c => {
            const customerPayments = payments.filter(p => p.customerId === c.id);
            const totalPaid = customerPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
            const remaining = c.agreedTotal - totalPaid;
            return { customer: c, remaining };
        }).filter(cr => cr.remaining > 0).sort((a, b) => b.remaining - a.remaining).slice(0, 10);
        
        tbody.innerHTML = customerRemaining.map(cr => `
            <tr>
                <td>${cr.customer.name}</td>
                <td>${cr.remaining.toLocaleString()} ر.س</td>
            </tr>
        `).join('');
        
    } else if (reportType === 'meters') {
        const totalMeters = customers.reduce((sum, c) => sum + (c.meters || 0), 0);
        tbody.innerHTML = `
            <tr>
                <td>إجمالي الأمتار المنفذة</td>
                <td>${totalMeters} م²</td>
            </tr>
        `;
        
    } else if (reportType === 'average') {
        const totalProfit = customers.reduce((sum, c) => {
            const customerMaterials = materials.filter(m => m.customerId === c.id);
            const totalMaterialsCost = customerMaterials.reduce((s, m) => s + (m.totalCost || 0), 0);
            return sum + (c.agreedTotal - totalMaterialsCost);
        }, 0);
        
        const averageProfit = customers.length > 0 ? totalProfit / customers.length : 0;
        
        tbody.innerHTML = `
            <tr>
                <td>متوسط الربح لكل عميل</td>
                <td>${averageProfit.toLocaleString()} ر.س</td>
            </tr>
        `;
    }
}

// Print Customer Details
function printCustomerDetails() {
    const printContent = document.getElementById('customerDetailsModal').querySelector('.modal-body').innerHTML;
    const originalContent = document.body.innerHTML;
    
    document.body.innerHTML = `
        <div style="padding: 20px; font-family: 'Cairo', sans-serif;">
            <h2 style="text-align: center; margin-bottom: 30px;">تقرير العميل</h2>
            ${printContent}
        </div>
    `;
    
    window.print();
    document.body.innerHTML = originalContent;
    location.reload();
}

// Print Monthly Report
function printMonthlyReport() {
    const reportContent = `
        <div style="padding: 20px; font-family: 'Cairo', sans-serif;">
            <h2 style="text-align: center; margin-bottom: 30px;">التقرير الشهري</h2>
            <p style="text-align: center; margin-bottom: 20px;">
                ${document.getElementById('reportMonth').selectedOptions[0].text} 
                ${document.getElementById('reportYear').value}
            </p>
            ${document.querySelector('#monthly-report-page .row.mb-4').innerHTML}
            ${document.querySelector('#monthly-report-page .table-wrapper').innerHTML}
        </div>
    `;
    
    const originalContent = document.body.innerHTML;
    document.body.innerHTML = reportContent;
    window.print();
    document.body.innerHTML = originalContent;
    location.reload();
}

// Show Toast Notification
function showToast(title, message, type = 'info') {
    const toastContainer = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `custom-toast ${type}`;
    
    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'exclamation-circle';
    if (type === 'warning') icon = 'exclamation-triangle';
    
    toast.innerHTML = `
        <i class="fas fa-${icon}"></i>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
    `;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Export Data
function exportData() {
    const data = {
        customers,
        materials,
        payments
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
}

// Import Data
function importData(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            customers = data.customers || [];
            materials = data.materials || [];
            payments = data.payments || [];
            
            saveData();
            showToast('نجاح', 'تم استيراد البيانات بنجاح', 'success');
            
            updateDashboard();
            updateCustomersTable();
            updateRecentTables();
            populateCustomerSelects();
        } catch (error) {
            showToast('خطأ', 'الملف غير صالح', 'error');
        }
    };
    reader.readAsText(file);
}