const sql = require('mssql');

// Cấu hình kết nối SQL Server
const config = {
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || 'Giang2005@',
  server: process.env.DB_SERVER || "-G22-DVGIANG\\SQLEXPRESS",
  database: process.env.DB_NAME || 'ATM_DB',
  options: {
    encrypt: true, // Sử dụng cho Azure
    trustServerCertificate: true // Cho local development
  },
  port: parseInt(process.env.DB_PORT) || 1433
};

// Pool connection
let pool = null;

const connectDB = async () => {
  try {
    if (pool) {
      return pool;
    }
    
    pool = await sql.connect(config);
    console.log('✅ SQL Server đã kết nối thành công!');
    console.log(`📊 Database: ${config.database}`);
    console.log(`🖥️  Server: ${config.server}`);
    
    return pool;
  } catch (error) {
    console.error('❌ Lỗi kết nối SQL Server:', error.message);
    throw error;
  }
};

// Tạo các bảng nếu chưa tồn tại
const initDatabase = async () => {
  try {
    const pool = await connectDB();
    
    // Tạo bảng Users
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
      CREATE TABLE Users (
        Id INT PRIMARY KEY IDENTITY(1,1),
        CardNumber NVARCHAR(6) UNIQUE NOT NULL,
        Pin NVARCHAR(4) NOT NULL,
        Name NVARCHAR(100) NOT NULL,
        Balance DECIMAL(18,2) NOT NULL DEFAULT 0,
        Email NVARCHAR(100),
        Phone NVARCHAR(20),
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedAt DATETIME NOT NULL DEFAULT GETDATE(),
        LastLogin DATETIME
      )
    `);
    
    // Tạo bảng Transactions
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Transactions' AND xtype='U')
      CREATE TABLE Transactions (
        Id INT PRIMARY KEY IDENTITY(1,1),
        UserId INT NOT NULL,
        Type NVARCHAR(20) NOT NULL,
        Amount DECIMAL(18,2) NOT NULL,
        BalanceAfter DECIMAL(18,2) NOT NULL,
        Details NVARCHAR(200),
        Message NVARCHAR(200),
        CreatedAt DATETIME NOT NULL DEFAULT GETDATE(),
        FOREIGN KEY (UserId) REFERENCES Users(Id)
      )
    `);
    
    // Tạo index
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Users_CardNumber')
      CREATE INDEX IX_Users_CardNumber ON Users(CardNumber)
    `);
    
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Transactions_UserId')
      CREATE INDEX IX_Transactions_UserId ON Transactions(UserId)
    `);
    
    console.log('✅ Database schema đã được khởi tạo!');
  } catch (error) {
    console.error('❌ Lỗi khởi tạo database:', error.message);
    throw error;
  }
};

module.exports = { connectDB, initDatabase, sql };