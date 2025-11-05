// Biến lưu trữ thông tin người dùng hiện tại
let currentUser = null;

// Hàm format số tiền
function formatMoney(amount) {
    return new Intl.NumberFormat('vi-VN').format(amount) + ' VNĐ';
}

// Hàm chuyển màn hình
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

// Hàm đăng nhập
async function login() {
    const cardNumber = document.getElementById('cardNumber').value;
    const pin = document.getElementById('pin').value;
    const errorDiv = document.getElementById('loginError');
    
    // Validate input
    if (!cardNumber || !pin) {
        showError(errorDiv, 'Vui lòng nhập đầy đủ thông tin!');
        return;
    }
    
    if (cardNumber.length !== 6) {
        showError(errorDiv, 'Số thẻ phải có 6 chữ số!');
        return;
    }
    
    if (pin.length !== 4) {
        showError(errorDiv, 'Mã PIN phải có 4 chữ số!');
        return;
    }
    
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cardNumber, pin })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            document.getElementById('userName').textContent = data.user.name;
            document.getElementById('displayCard').textContent = maskCard(data.user.cardNumber);
            showScreen('menuScreen');
            clearInputs();
        } else {
            showError(errorDiv, data.message);
        }
    } catch (error) {
        showError(errorDiv, 'Lỗi kết nối! Vui lòng thử lại.');
    }
}

// Hàm hiển thị lỗi
function showError(element, message) {
    element.textContent = message;
    element.classList.add('show');
    setTimeout(() => {
        element.classList.remove('show');
    }, 3000);
}

// Hàm ẩn số thẻ
function maskCard(cardNumber) {
    return '** ' + cardNumber.slice(-4);
}

// Hàm xóa input
function clearInputs() {
    document.getElementById('cardNumber').value = '';
    document.getElementById('pin').value = '';
    document.getElementById('customAmount').value = '';
}

// Hàm hiển thị menu chính
function showMenu() {
    showScreen('menuScreen');
}

// Hàm kiểm tra số dư
async function showBalance() {
    try {
        const response = await fetch('/api/balance', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cardNumber: currentUser.cardNumber })
        });
        
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('balanceAmount').textContent = formatMoney(data.balance);
            document.getElementById('balanceTime').textContent = 
                'Ngày: ' + new Date().toLocaleString('vi-VN');
            showScreen('balanceScreen');
        }
    } catch (error) {
        alert('Lỗi kết nối!');
    }
}

// Hàm hiển thị màn hình rút tiền
function showWithdraw() {
    document.getElementById('withdrawError').textContent = '';
    showScreen('withdrawScreen');
}

// Hàm rút tiền với số tiền cố định
async function withdraw(amount) {
    await processWithdraw(amount);
}

// Hàm rút tiền với số tiền tùy chỉnh
async function withdrawCustom() {
    const amount = parseInt(document.getElementById('customAmount').value);
    const errorDiv = document.getElementById('withdrawError');
    
    if (!amount || isNaN(amount)) {
        showError(errorDiv, 'Vui lòng nhập số tiền!');
        return;
    }
    
    if (amount < 50000) {
        showError(errorDiv, 'Số tiền rút tối thiểu là 50,000 VNĐ!');
        return;
    }
    
    await processWithdraw(amount);
}

// Hàm xử lý rút tiền
async function processWithdraw(amount) {
    const errorDiv = document.getElementById('withdrawError');
    
    try {
        const response = await fetch('/api/withdraw', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                cardNumber: currentUser.cardNumber, 
                amount: amount 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Cập nhật số dư
            currentUser.balance = data.balance;
            
            // Hiển thị biên lai
            document.getElementById('receiptAmount').textContent = formatMoney(amount);
            document.getElementById('receiptTime').textContent = data.transaction.time;
            document.getElementById('receiptBalance').textContent = formatMoney(data.balance);
            
            showScreen('receiptScreen');
            clearInputs();
        } else {
            showError(errorDiv, data.message);
        }
    } catch (error) {
        showError(errorDiv, 'Lỗi kết nối! Vui lòng thử lại.');
    }
}

// Hàm hiển thị lịch sử giao dịch
async function showHistory() {
    try {
        const response = await fetch('/api/transactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cardNumber: currentUser.cardNumber })
        });
        
        const data = await response.json();
        
        if (data.success) {
            const listDiv = document.getElementById('transactionList');
            
            if (data.transactions.length === 0) {
                listDiv.innerHTML = '<p class="no-data">Chưa có giao dịch nào</p>';
            } else {
                listDiv.innerHTML = data.transactions.map(t => {
                    const isReceive = t.type === 'Nhận tiền';
                    const amountClass = isReceive ? 'transaction-amount' : 'transaction-amount';
                    const amountPrefix = isReceive ? '+' : '-';
                    const amountColor = isReceive ? 'color: #2ecc71' : 'color: #e74c3c';
                    
                    return `
                        <div class="transaction-item">
                            <div class="transaction-header">
                                <span class="transaction-type">${t.type}</span>
                                <span class="${amountClass}" style="${amountColor}">${amountPrefix}${formatMoney(t.amount)}</span>
                            </div>
                            ${t.details ? `<div style="font-size: 13px; color: #95a5a6; margin: 5px 0;">${t.details}</div>` : ''}
                            ${t.message ? `<div style="font-size: 12px; color: #3498db; font-style: italic;">💬 ${t.message}</div>` : ''}
                            <div class="transaction-details">
                                <span>${t.time}</span>
                                <span>Số dư: ${formatMoney(t.balanceAfter)}</span>
                            </div>
                        </div>
                    `;
                }).join('');
            }
            
            showScreen('historyScreen');
        }
    } catch (error) {
        alert('Lỗi kết nối!');
    }
}

// Hàm hiển thị màn hình chuyển tiền
function showTransfer() {
    document.getElementById('recipientCard').value = '';
    document.getElementById('transferAmount').value = '';
    document.getElementById('transferMessage').value = '';
    document.getElementById('transferError').textContent = '';
    showScreen('transferScreen');
}

// Hàm xác nhận chuyển tiền
async function confirmTransfer() {
    const recipientCard = document.getElementById('recipientCard').value;
    const amount = parseInt(document.getElementById('transferAmount').value);
    const message = document.getElementById('transferMessage').value;
    const errorDiv = document.getElementById('transferError');
    
    // Validate input
    if (!recipientCard) {
        showError(errorDiv, 'Vui lòng nhập số thẻ người nhận!');
        return;
    }
    
    if (recipientCard.length !== 6) {
        showError(errorDiv, 'Số thẻ phải có 6 chữ số!');
        return;
    }
    
    if (!amount || isNaN(amount)) {
        showError(errorDiv, 'Vui lòng nhập số tiền!');
        return;
    }
    
    if (amount < 10000) {
        showError(errorDiv, 'Số tiền chuyển tối thiểu là 10,000 VNĐ!');
        return;
    }
    
    // Xác nhận với người dùng
    const confirmMsg = `Bạn có chắc muốn chuyển ${formatMoney(amount)} đến thẻ ${recipientCard}?`;
    if (!confirm(confirmMsg)) {
        return;
    }
    
    try {
        const response = await fetch('/api/transfer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                fromCard: currentUser.cardNumber,
                toCard: recipientCard,
                amount: amount,
                message: message
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Cập nhật số dư
            currentUser.balance = data.balance;
            
            // Hiển thị biên lai
            document.getElementById('transferRecipientName').textContent = data.recipientName;
            document.getElementById('transferRecipientCard').textContent = maskCard(recipientCard);
            document.getElementById('transferReceiptAmount').textContent = formatMoney(amount);
            document.getElementById('transferReceiptMessage').textContent = message || '(Không có)';
            document.getElementById('transferReceiptTime').textContent = data.transaction.time;
            document.getElementById('transferReceiptBalance').textContent = formatMoney(data.balance);
            
            showScreen('transferReceiptScreen');
        } else {
            showError(errorDiv, data.message);
        }
    } catch (error) {
        showError(errorDiv, 'Lỗi kết nối! Vui lòng thử lại.');
    }
}

// Hàm đăng xuất
function logout() {
    if (confirm('Bạn có chắc muốn thoát?')) {
        currentUser = null;
        clearInputs();
        showScreen('loginScreen');
    }
}

// Hàm hiển thị tài khoản demo
async function showDemoAccounts() {
    try {
        const response = await fetch('/api/demo-accounts');
        const data = await response.json();
        
        if (data.success && data.accounts.length > 0) {
            let html = '<div class="demo-accounts-modal">';
            html += '<div class="demo-accounts-content">';
            html += '<h3>📋 Tài khoản Demo có sẵn</h3>';
            html += '<p style="color: #95a5a6; font-size: 14px; margin-bottom: 20px;">Danh sách tài khoản trong database để test</p>';
            html += '<table class="demo-table">';
            html += '<thead><tr><th>Số thẻ</th><th>Tên</th><th>PIN</th><th>Số dư</th></tr></thead>';
            html += '<tbody>';
            
            data.accounts.forEach(acc => {
                html += `<tr>
                    <td><strong>${acc.CardNumber}</strong></td>
                    <td>${acc.Name}</td>
                    <td><code>${acc.PinHint}</code></td>
                    <td>${acc.BalanceFormatted} VNĐ</td>
                </tr>`;
            });
            
            html += '</tbody></table>';
            html += '<p style="color: #e74c3c; font-size: 13px; margin-top: 15px;">⚠️ Lưu ý: PIN thật được lưu trong database. Kiểm tra bảng Users trong SSMS để xem PIN đầy đủ.</p>';
            html += '<button class="btn btn-secondary" onclick="closeDemoModal()" style="margin-top: 20px;">Đóng</button>';
            html += '</div></div>';
            
            document.body.insertAdjacentHTML('beforeend', html);
        }
    } catch (error) {
        alert('Không thể tải danh sách tài khoản!');
    }
}

// Hàm đóng modal
function closeDemoModal() {
    const modal = document.querySelector('.demo-accounts-modal');
    if (modal) {
        modal.remove();
    }
}

// Xử lý Enter key
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('cardNumber').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            document.getElementById('pin').focus();
        }
    });
    
    document.getElementById('pin').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            login();
        }
    });
    
    document.getElementById('customAmount').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            withdrawCustom();
        }
    });
    
    document.getElementById('transferAmount').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            confirmTransfer();
        }
    });
});