-- ============================================================
-- ATM System - Database Setup Script
-- SQL Server Edition
-- ============================================================

-- Tạo Database
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'ATM_System')
BEGIN
    CREATE DATABASE ATM_System;
    PRINT '✓ Database ATM_System đã được tạo';
END
ELSE
BEGIN
    PRINT '! Database ATM_System đã tồn tại';
END
GO

USE ATM_System;
GO

-- ============================================================
-- Tạo Bảng Users
-- ============================================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
BEGIN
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
    );
    PRINT '✓ Bảng Users đã được tạo';
END
ELSE
BEGIN
    PRINT '! Bảng Users đã tồn tại';
END
GO

-- ============================================================
-- Tạo Bảng Transactions
-- ============================================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Transactions' AND xtype='U')
BEGIN
    CREATE TABLE Transactions (
        Id INT PRIMARY KEY IDENTITY(1,1),
        UserId INT NOT NULL,
        Type NVARCHAR(20) NOT NULL,
        Amount DECIMAL(18,2) NOT NULL,
        BalanceAfter DECIMAL(18,2) NOT NULL,
        Details NVARCHAR(200),
        Message NVARCHAR(200),
        CreatedAt DATETIME NOT NULL DEFAULT GETDATE(),
        CONSTRAINT FK_Transactions_Users FOREIGN KEY (UserId) 
            REFERENCES Users(Id) ON DELETE CASCADE
    );
    PRINT '✓ Bảng Transactions đã được tạo';
END
ELSE
BEGIN
    PRINT '! Bảng Transactions đã tồn tại';
END
GO

-- ============================================================
-- Tạo Indexes
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Users_CardNumber')
BEGIN
    CREATE INDEX IX_Users_CardNumber ON Users(CardNumber);
    PRINT '✓ Index IX_Users_CardNumber đã được tạo';
END
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Transactions_UserId')
BEGIN
    CREATE INDEX IX_Transactions_UserId ON Transactions(UserId);
    PRINT '✓ Index IX_Transactions_UserId đã được tạo';
END
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Transactions_CreatedAt')
BEGIN
    CREATE INDEX IX_Transactions_CreatedAt ON Transactions(CreatedAt DESC);
    PRINT '✓ Index IX_Transactions_CreatedAt đã được tạo';
END
GO

-- ============================================================
-- Insert dữ liệu mẫu
-- ============================================================
IF NOT EXISTS (SELECT * FROM Users WHERE CardNumber = '123456')
BEGIN
    INSERT INTO Users (CardNumber, Pin, Name, Balance, Email, Phone)
    VALUES 
        ('123456', '1234', N'Nguyễn Văn A', 5000000, 'nguyenvana@email.com', '0912345678'),
        ('654321', '4321', N'Trần Thị B', 2000000, 'tranthib@email.com', '0987654321'),
        ('111111', '1111', N'Lê Văn C', 10000000, 'levanc@email.com', '0901111111'),
        ('222222', '2222', N'Phạm Thị D', 3500000, 'phamthid@email.com', '0902222222');
    
    PRINT '✓ Đã thêm 4 tài khoản mẫu';
END
ELSE
BEGIN
    PRINT '! Dữ liệu mẫu đã tồn tại';
END
GO

-- ============================================================
-- Kiểm tra kết quả
-- ============================================================
PRINT '';
PRINT '================================================';
PRINT 'THÔNG TIN DATABASE';
PRINT '================================================';

SELECT 
    'Users' as TableName,
    COUNT(*) as RecordCount
FROM Users
UNION ALL
SELECT 
    'Transactions' as TableName,
    COUNT(*) as RecordCount
FROM Transactions;

PRINT '';
PRINT '================================================';
PRINT 'DANH SÁCH TÀI KHOẢN';
PRINT '================================================';

SELECT 
    CardNumber as [Số thẻ],
    Name as [Tên],
    FORMAT(Balance, 'N0') + ' VNĐ' as [Số dư],
    Pin as [PIN],
    Email,
    Phone as [Điện thoại]
FROM Users
ORDER BY Id;

PRINT '';
PRINT '✅ Setup database hoàn tất!';
GO