require('dotenv').config
const express = require('express');
const path = require('path');
const { connectDB, initDatabase, sql } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true}));
app.use(express.static('public'));

// request logging middleware
app.use((red,res,next)=>{
  console.log(`${new Date().toISOString()}-${red.method} $(red.path)`);
  next();
});
// Khởi tạo database
let pool;
const initServer = async () => {
  try {
    pool = await connectDB();
    await initDatabase();
  } catch (error) {
    console.error('Lỗi khởi tạo server:', error);
    process.exit(1);
  }
};

// Route đăng nhập
app.post('/api/login', async (req, res) => {
  try {
    const { cardNumber, pin } = req.body;
    if (!cardNumber|| !pin){
      return res.json({ success:false,message:'Vui lòng nhập đẩy đủ thông tin!'})
    }
    const result = await pool.request()
      .input('cardNumber', sql.NVarChar, cardNumber)
      .input('pin', sql.NVarChar, pin)
      .query(`
        SELECT Id, CardNumber, Name, Balance, Email, Phone
        FROM Users
        WHERE CardNumber = @cardNumber AND Pin = @pin AND IsActive = 1
      `);
    
    if (result.recordset.length > 0) {
      const user = result.recordset[0];
      
      // Cập nhật LastLogin
      await pool.request()
        .input('id', sql.Int, user.Id)
        .query('UPDATE Users SET LastLogin = GETDATE() WHERE Id = @id');
      
      res.json({
        success: true,
        user: {
          id: user.Id,
          cardNumber: user.CardNumber,
          name: user.Name,
          balance: user.Balance,
          email: user.Email,
          phone: user.Phone
        }
      });
    } else {
      res.json({ success: false, message: 'Số thẻ hoặc mã PIN không đúng!' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.json({ success: false, message: 'Lỗi server!' });
  }
});

// Route kiểm tra số dư
app.post('/api/balance', async (req, res) => {
  try {
    const { cardNumber } = req.body;
    
    const result = await pool.request()
      .input('cardNumber', sql.NVarChar, cardNumber)
      .query('SELECT Balance FROM Users WHERE CardNumber = @cardNumber');
    
    if (result.recordset.length > 0) {
      res.json({ success: true, balance: result.recordset[0].Balance });
    } else {
      res.json({ success: false, message: 'Không tìm thấy tài khoản!' });
    }
  } catch (error) {
    console.error('Balance error:', error);
    res.json({ success: false, message: 'Lỗi server!' });
  }
});

// Route rút tiền
app.post('/api/withdraw', async (req, res) => {
  const transaction = new sql.Transaction(pool);
  
  try {
    const { cardNumber, amount } = req.body;
    
    // Kiểm tra bội số 50000
    if (amount % 50000 !== 0) {
      return res.json({ success: false, message: 'Số tiền phải là bội số của 50,000 VNĐ!' });
    }
    
    // Kiểm tra giới hạn
    if (amount > 50000000) {
      return res.json({ success: false, message: 'Số tiền rút tối đa là 50,000,000 VNĐ!' });
    }
    // Số tiền rút tối thiểu
    if( amount < 50000){
      return res.json({ success: false, message:'Số tiền rút tối thiểu là 50,000 VNĐ!'})
    }
    
    await transaction.begin();
    
    // Lấy thông tin user
    const userResult = await transaction.request()
      .input('cardNumber', sql.NVarChar, cardNumber)
      .query('SELECT Id, Balance FROM Users WHERE CardNumber = @cardNumber');
    
    if (userResult.recordset.length === 0) {
      await transaction.rollback();
      return res.json({ success: false, message: 'Không tìm thấy tài khoản!' });
    }
    
    const user = userResult.recordset[0];
    
    // Kiểm tra số dư
    if (user.Balance < amount) {
      await transaction.rollback();
      return res.json({ success: false, message: 'Số dư không đủ!' });
    }
    // Kiểm tra số dư tối thiểu 50,000 VNĐ
    const newBalance = user.Balance - amount;
    if( newBalance < 50000){
      await transaction.rollback();
      return res.json({
        success: false,
        message: 'Số dư tối thiểu phải giữ lại là 50,000 VNĐ! Vui lòng giảm số tiền rút'
      });
    }
    
    // Cập nhật số dư
    await transaction.request()
      .input('balance', sql.Decimal(18, 2), newBalance)
      .input('id', sql.Int, user.Id)
      .query('UPDATE Users SET Balance = @balance WHERE Id = @id');
    
    // Lưu giao dịch
    await transaction.request()
      .input('userId', sql.Int, user.Id)
      .input('type', sql.NVarChar, 'Rút tiền')
      .input('amount', sql.Decimal(18, 2), amount)
      .input('balanceAfter', sql.Decimal(18, 2), newBalance)
      .query(`
        INSERT INTO Transactions (UserId, Type, Amount, BalanceAfter)
        VALUES (@userId, @type, @amount, @balanceAfter)
      `);
    
    await transaction.commit();
    
    res.json({
      success: true,
      balance: newBalance,
      transaction: {
        type: 'Rút tiền',
        amount: amount,
        time: new Date().toLocaleString('vi-VN'),
        balanceAfter: newBalance
      }
    });
    
  } catch (error) {
    await transaction.rollback();
    console.error('Withdraw error:', error);
    res.json({ success: false, message: 'Lỗi server!' });
  }
});

// Route chuyển tiền
app.post('/api/transfer', async (req, res) => {
  const transaction = new sql.Transaction(pool);
  
  try {
    const { fromCard, toCard, amount, message } = req.body;
    
    // Validate
    if (fromCard === toCard) {
      return res.json({ success: false, message: 'Không thể chuyển tiền cho chính mình!' });
    }
    
    if (amount < 10000) {
      return res.json({ success: false, message: 'Số tiền chuyển tối thiểu là 10,000 VNĐ!' });
    }
    
    if (amount > 50000000) {
      return res.json({ success: false, message: 'Số tiền chuyển tối đa là 50,000,000 VNĐ!' });
    }
    
    await transaction.begin();
    
    // Lấy thông tin người gửi
    const fromResult = await transaction.request()
      .input('cardNumber', sql.NVarChar, fromCard)
      .query('SELECT Id, Name, Balance FROM Users WHERE CardNumber = @cardNumber');
    
    if (fromResult.recordset.length === 0) {
      await transaction.rollback();
      return res.json({ success: false, message: 'Không tìm thấy tài khoản nguồn!' });
    }
    
    // Lấy thông tin người nhận
    const toResult = await transaction.request()
      .input('cardNumber', sql.NVarChar, toCard)
      .query('SELECT Id, Name, Balance FROM Users WHERE CardNumber = @cardNumber');
    
    if (toResult.recordset.length === 0) {
      await transaction.rollback();
      return res.json({ success: false, message: 'Số thẻ người nhận không tồn tại!' });
    }
    
    const fromUser = fromResult.recordset[0];
    const toUser = toResult.recordset[0];
    
    // Kiểm tra số dư
    if (fromUser.Balance < amount) {
      await transaction.rollback();
      return res.json({ success: false, message: 'Số dư không đủ để thực hiện giao dịch!' });
    }
    // Kiển tra số dư tối thiểu 50,000 VNĐ!
    const fromNewBalance = fromUser.Balance - amount;
    if( fromNewBalance< 50000){
      await transaction.rollback();
      return res.json({
        success: false,
        message: 'Số dư tối thiểu phải giữ lại là 50.000 VNĐ! Vui lòng giảm số tiền chuyển'
      });
    }
    const toNewBalance = toUser.Balance + amount;
    // Cập nhật số dư người gửi
    await transaction.request()
      .input('balance', sql.Decimal(18, 2), fromNewBalance)
      .input('id', sql.Int, fromUser.Id)
      .query('UPDATE Users SET Balance = @balance WHERE Id = @id');
    
    // Cập nhật số dư người nhận
    await transaction.request()
      .input('balance', sql.Decimal(18, 2), toNewBalance)
      .input('id', sql.Int, toUser.Id)
      .query('UPDATE Users SET Balance = @balance WHERE Id = @id');
    
    const time = new Date().toLocaleString('vi-VN');
    const details1 = `Chuyển đến ${toUser.Name} (** ${toCard.slice(-4)})`;
    const details2 = `Nhận từ ${fromUser.Name} (** ${fromCard.slice(-4)})`;
    
    // Lưu giao dịch người gửi
    await transaction.request()
      .input('userId', sql.Int, fromUser.Id)
      .input('type', sql.NVarChar, 'Chuyển tiền')
      .input('amount', sql.Decimal(18, 2), amount)
      .input('balanceAfter', sql.Decimal(18, 2), fromNewBalance)
      .input('details', sql.NVarChar, details1)
      .input('message', sql.NVarChar, message || '')
      .query(`
        INSERT INTO Transactions (UserId, Type, Amount, BalanceAfter, Details, Message)
        VALUES (@userId, @type, @amount, @balanceAfter, @details, @message)
      `);
    
    // Lưu giao dịch người nhận
    await transaction.request()
      .input('userId', sql.Int, toUser.Id)
      .input('type', sql.NVarChar, 'Nhận tiền')
      .input('amount', sql.Decimal(18, 2), amount)
      .input('balanceAfter', sql.Decimal(18, 2), toNewBalance)
      .input('details', sql.NVarChar, details2)
      .input('message', sql.NVarChar, message || '')
      .query(`
        INSERT INTO Transactions (UserId, Type, Amount, BalanceAfter, Details, Message)
        VALUES (@userId, @type, @amount, @balanceAfter, @details, @message)
      `);
    
    await transaction.commit();
    
    res.json({
      success: true,
      balance: fromNewBalance,
      transaction: {
        type: 'Chuyển tiền',
        amount: amount,
        time: time,
        balanceAfter: fromNewBalance,
        details: details1,
        message: message || ''
      },
      recipientName: toUser.Name
    });
    
  } catch (error) {
    await transaction.rollback();
    console.error('Transfer error:', error);
    res.json({ success: false, message: 'Lỗi server!' });
  }
});

// Route lịch sử giao dịch
app.post('/api/transactions', async (req, res) => {
  try {
    const { cardNumber } = req.body;
    
    const result = await pool.request()
      .input('cardNumber', sql.NVarChar, cardNumber)
      .query(`
        SELECT TOP 10 t.Type, t.Amount, t.BalanceAfter, t.Details, t.Message,
               FORMAT(t.CreatedAt, 'dd/MM/yyyy HH:mm:ss', 'vi-VN') as Time
        FROM Transactions t
        INNER JOIN Users u ON t.UserId = u.Id
        WHERE u.CardNumber = @cardNumber
        ORDER BY t.CreatedAt DESC
      `);
    
    const transactions = result.recordset.map(t => ({
      type: t.Type,
      amount: t.Amount,
      balanceAfter: t.BalanceAfter,
      details: t.Details,
      message: t.Message,
      time: t.Time
    }));
    
    res.json({ success: true, transactions });
    
  } catch (error) {
    console.error('Transactions error:', error);
    res.json({ success: false, message: 'Lỗi server!' });
  }
});

// Route admin - Danh sách users
app.get('/api/admin/users', async (req, res) => {
  try {
    const result = await pool.request().query(`
      SELECT Id, CardNumber, Name, Balance, Email, Phone, IsActive,
             FORMAT(CreatedAt, 'dd/MM/yyyy HH:mm', 'vi-VN') as CreatedAt,
             FORMAT(LastLogin, 'dd/MM/yyyy HH:mm', 'vi-VN') as LastLogin
      FROM Users
      ORDER BY CreatedAt DESC
    `);
    
    res.json({ success: true, users: result.recordset });
  } catch (error) {
    console.error('Get users error:', error);
    res.json({ success: false, message: 'Lỗi server!' });
  }
});

// Route lấy danh sách tài khoản demo (không bao gồm PIN)
app.get('/api/demo-accounts', async (req, res) => {
  try {
    const result = await pool.request().query(`
      SELECT CardNumber, Name, 
             LEFT(Pin, 1) + '***' as PinHint,
             FORMAT(Balance, 'N0') as BalanceFormatted
      FROM Users
      WHERE IsActive = 1
      ORDER BY Id
    `);
    
    res.json({ success: true, accounts: result.recordset });
  } catch (error) {
    console.error('Get demo accounts error:', error);
    res.json({ success: false, message: 'Lỗi server!' });
  }
});
// Admin: Create user
app.post('/api/admin/create-user', async (req, res) => {
  try {
    const { cardNumber, pin, name, balance, email, phone } = req.body;
    
    // Validate
    if (!cardNumber || !pin || !name) {
      return res.json({ success: false, message: 'Thiếu thông tin bắt buộc!' });
    }
    
    if (cardNumber.length !== 6) {
      return res.json({ success: false, message: 'Số thẻ phải có 6 chữ số!' });
    }
    
    if (pin.length !== 4) {
      return res.json({ success: false, message: 'PIN phải có 4 chữ số!' });
    }
    
    // Check existing
    const existing = await pool.request()
      .input('cardNumber', sql.NVarChar, cardNumber)
      .query('SELECT Id FROM Users WHERE CardNumber = @cardNumber');
    
    if (existing.recordset.length > 0) {
      return res.json({ success: false, message: 'Số thẻ đã tồn tại!' });
    }
    
    // Insert new user
    await pool.request()
      .input('cardNumber', sql.NVarChar, cardNumber)
      .input('pin', sql.NVarChar, pin)
      .input('name', sql.NVarChar, name)
      .input('balance', sql.Decimal(18, 2), balance || 0)
      .input('email', sql.NVarChar, email || '')
      .input('phone', sql.NVarChar, phone || '')
      .query(`
        INSERT INTO Users (CardNumber, Pin, Name, Balance, Email, Phone)
        VALUES (@cardNumber, @pin, @name, @balance, @email, @phone)
      `);
    
    res.json({ success: true, message: 'Tạo tài khoản thành công!' });
    
  } catch (error) {
    console.error('Create user error:', error);
    res.json({ success: false, message: 'Lỗi server!' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  if (pool) {
    await pool.close();
  }
  process.exit(0);
});
// Khởi động server
initServer().then(() => {
  app.listen(PORT, () => {
    console.log(`\n${'═'.repeat(60)}`);
    console.log(`🏧 ATM System - SQL Server Edition`);
    console.log(`${'═'.repeat(60)}`);
    console.log(`🌐 Server: http://localhost:${PORT}`);
    console.log(`📊 Database: Microsoft SQL Server`);
    console.log(`${'═'.repeat(60)}`);
    console.log(`\n💡 Lưu ý: Chạy 'npm run seed' để tạo dữ liệu mẫu!\n`);
  });
});
