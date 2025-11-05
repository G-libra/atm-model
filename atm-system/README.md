🏧 Hệ thống ATM - SQL Server
Ứng dụng web mô phỏng hệ thống rút tiền tự động (ATM) với Microsoft SQL Server, được xây dựng bằng Node.js, Express và mssql.
📋 Mô tả
Sử dụng SQL Server & các tính năng:

💳 Đăng nhập bằng thẻ ATM và mã PIN
💰 Kiểm tra số dư tài khoản realtime
💵 Rút tiền với validation đầy đủ
💸 Chuyển tiền giữa các tài khoản
📜 Lịch sử giao dịch chi tiết
🧾 Biên lai giao dịch
💾 Cơ sở dữ liệu SQL Server với xử lý giao dịch
🔒 ACID compliance đảm bảo tính toàn vẹn dữ liệu

🚀 Yêu cầu hệ thống

Node.js 14+
Microsoft SQL Server (Phiên bản Express/Developer/Standard)
SQL Server Management Studio (SSMS) 21
npm (Trình quản lý gói Node)

📥 Cài đặt SQL Server
Windows (Khuyến nghị):

SQL Server 2022 Express (MIỄN PHÍ) :

Tải xuống: https://www.microsoft.com/sql-server/sql-server-downloads
Chọn "Basic" installation
Đặt SA password mạnh (VD: YourStrongPassword123)
Ghi nhớ server name (thường là localhost hoặc .\SQLEXPRESS)


SQL Server Management Studio 21 :

Tải xuống: https://aka.ms/ssmsfullsetup
Cài đặt và kết nối với server



Kiểm tra cài đặt:
bash
# Mở SSMS
# Server: -G22-DVGIANG\SQLEXPRESS
# Auth: SQL Server Authentication
# Login: sa
# Password: (G******05@)
📦 Cài đặt Project
1. Sao chép/Tải xuống dự án
bash
cd atm-system


2. Cài đặt dependencies
bash
npm install


3. Cấu hình database
Tạo/sửa file .env:
môi trườngPORT=3000
DB_USER=sa
DB_PASSWORD=YourStrongPassword123  # Thay bằng password của bạn
DB_SERVER=localhost                # Hoặc .\SQLEXPRESS
DB_NAME=ATM_System
DB_PORT=1433


4. Khởi tạo database và seed data
bash
npm run seed
Script này sẽ tự động:

✅ Tạo databaseATM_System
✅ Tạo bảng Users với các constraints
✅ Tạo bảng Transactions với foreign keys
✅ Tạo indexes để tối ưu query
✅ Insert 4 tài khoản demo

5. Chạy server
bash
npm start

Hoặc chế độ phát triển:
bash
npm run dev

6. Truy cập ứng dụng
http://localhost:3000



🔑 Tài khoản Demo
Người dùng      Số thẻ     PIN     Số dư          E-mail                Điện thoại
Nguyễn Văn A    123456     1234    5,000,000 VNĐ  nguyenvana@email.com  0912345678
Trần Thị B      654321     4321    2,000,000 VNĐ  trantib@email.com     0987654321 
Lê Văn C        111111     1111    10,000,000 VNĐ levanc@email.com      0901111111
Phạm Thị D      222222     2222    3,500,000 VNĐ  phamthid@email.com    0902222222


📁 Cấu trúc Project
atm-system/
├── config/
│   └── database.js          # Cấu hình SQL Server connection
├── scripts/
│   └── seedDatabase.js      # Script seed data
├── public/
│   ├── index.html          # Frontend UI
│   ├── style.css           # Styling
│   └── script.js           # Client logic
├── server.js               # Backend API với SQL Server
├── package.json            # Dependencies
├── .env                    # Environment variables
├── .gitignore             
└── README.md              # Tài liệu 


✨ Tính năng chính
1. 💳 Đăng nhập an toàn

Xác thực với SQL Server
Theo dõi dấu thời gian LastLogin
Validation cardNumber và PIN

2. 💰 Kiểm tra số dư

Query realtime từ database
Hiển thị số dư chính xác
Format tiền tệ Việt Nam

3. 💵 Rút tiền với Transaction

SQL Transaction để đảm bảo ACID
Rollback nếu có lỗi
Validation: bội số 50K, giới hạn 5M
Tự động cập nhật số dư
Lưu history vào Transactions table

4. 💸 Chuyển tiền an toàn

BEGIN TRANSACTION để đảm bảo atomic
Cập nhật 2 accounts đồng thời
Rollback nếu fail
Lưu transaction cho cả 2 bên
Validation đầy đủ

5. 📜 Lịch sử giao dịch

Truy vấn JOIN Người dùng & Giao dịch
Hiển thị 10 giao dịch gần nhất
Phân loại: Rút tiền (+màu đỏ), Nhận tiền (+màu xanh), Chuyển tiền
Format datetime chuẩn VN

6. 🔒 Tính năng cơ sở dữ liệu

Foreign Keys: Đảm bảo referential integrity
Indexes: Tối ưu performance
Giao dịch : Tuân thủ ACID
Ràng buộc : Xác thực dữ liệu
Auto Identity: Primary keys tự tăng

🛠️ Công nghệ sử dụng
Backend

Node.js - Thời gian chạy JavaScript
Express.js - Khung web
mssql - Máy khách Microsoft SQL Server
dotenv - Biến môi trường

Database    

Microsoft SQL Server - RDBMS
T-SQL - Ngôn ngữ truy vấn
SSMS - Công cụ quản lý

Frontend

HTML5 - Cấu trúc
CSS3 - Kiểu dáng (thiết kế hiện đại)
Vanilla JavaScript - Logic

📊 Sơ đồ cơ sở dữ liệu
Bảng Users
sql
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

CREATE INDEX IX_Users_CardNumber ON Users(CardNumber);


Bảng Transactions
sql
CREATE TABLE Transactions (
  Id INT PRIMARY KEY IDENTITY(1,1),
  UserId INT NOT NULL,
  Type NVARCHAR(20) NOT NULL,  -- Rút tiền, Chuyển tiền, Nhận tiền
  Amount DECIMAL(18,2) NOT NULL,
  BalanceAfter DECIMAL(18,2) NOT NULL,
  Details NVARCHAR(200),
  Message NVARCHAR(200),
  CreatedAt DATETIME NOT NULL DEFAULT GETDATE(),
  FOREIGN KEY (UserId) REFERENCES Users(Id)
);

CREATE INDEX IX_Transactions_UserId ON Transactions(UserId);


🔌 Điểm cuối API
Phương pháp    Điểm cuối          Mô tả               Giao dịch
BƯU KIỆN       /api/login         Đăng nhập              ❌
BƯU KIỆN       /api/balance       Kiểm tra số dư         ❌
BƯU KIỆN       /api/withdraw      Rút tiền               ✅
BƯU KIỆN       /api/transfer      Chuyển tiền            ✅
BƯU KIỆN       /api/transactions  Lịch sử giao dịch      ❌
LẤY            /api/admin/users   Danh sách users        ❌


💡 SQL Queries hữu ích
Xem tất cả users
sql
SELECT * FROM Users;
Xem số dư của một user
sql
SELECT CardNumber, Name, Balance 
FROM Users 
WHERE CardNumber = '123456';
Xem lịch sử giao dịch
sql
SELECT u.Name, t.Type, t.Amount, t.BalanceAfter, 
       t.Details, t.Message, t.CreatedAt
FROM Transactions t
INNER JOIN Users u ON t.UserId = u.Id
ORDER BY t.CreatedAt DESC;
Xem tổng tiền trong hệ thống
sql
SELECT SUM(Balance) as TotalMoney,
       COUNT(*) as TotalUsers
FROM Users
WHERE IsActive = 1;
Xem top users có số dư cao nhất
sql
SELECT TOP 5 Name, CardNumber, Balance
FROM Users
ORDER BY Balance DESC;
Xem số lượng giao dịch theo loại
sql
SELECT Type, COUNT(*) as Count, SUM(Amount) as TotalAmount
FROM Transactions
GROUP BY Type;
🎯 Hướng dẫn sử dụng
Test chuyển tiền đầy đủ:

Mở SSMS và chạy query ban đầu:
sql
SELECT CardNumber, Name, Balance FROM Users WHERE CardNumber IN ('123456', '654321');

Đăng nhập web: 123456 / 1234
Chuyển tiền: 100,000 VNĐ → 654321 với nội dung "Test"
Xem biên lai
Quay lại SSMS và F5 để refresh query → Thấy số dư thay đổi!
Xem giao dịch:
sql
SELECT u.Name, t.Type, t.Amount, t.Details, t.Message
FROM Transactions t
INNER JOIN Users u ON t.UserId = u.Id
WHERE t.Type IN ('Chuyển tiền', 'Nhận tiền')
ORDER BY t.CreatedAt DESC;

Đăng xuất và login 654321 / 4321
Kiểm tra số dư → Tăng 100,000!
Xem lịch sử → Có giao dịch "Nhận tiền"

🐛 Khắc phục sự cố
❌ "Đăng nhập không thành công cho người dùng 'sa'"
Giải pháp:

Mở SSMS → Kết nối
Nhấp chuột phải vào máy chủ → Thuộc tính → Bảo mật
Chọn "Chế độ xác thực SQL Server và Windows"
Khởi động lại dịch vụ SQL Server (services.msc)

❌ "Không thể kết nối với máy chủ cục bộ"
Giải pháp:

Kiểm tra SQL Server service đang chạy
Trình quản lý cấu hình SQL Server → TCP/IP → Đã bật
Khởi động lại SQL Server

❌ "Cơ sở dữ liệu 'ATM_System' không tồn tại"
bash
npm run seed
❌ Queries chạy chậm
sql-- Rebuild indexes
ALTER INDEX ALL ON Users REBUILD;
ALTER INDEX ALL ON Transactions REBUILD;

-- Update statistics
UPDATE STATISTICS Users;
UPDATE STATISTICS Transactions;
🔒 Bảo mật (Production Ready)
Để deploy production, cần implement:

Băm mật khẩu:
bash
npm install bcryptjs
Hash PIN thay vì lưu plain text

Xác thực JWT:
bash
npm install jsonwebtoken
Xác thực dựa trên mã thông báo

Phòng chống SQL Injection:


✅ Đã triển khai: Truy vấn tham số
✅ Xác thực đầu vào
✅ Chống tấn công SQL an toàn


Giới hạn tốc độ:
bash
npm install express-rate-limit

HTTPS và SSL:


Sử dụng certificate


Mã hóa:


Mã hóa dữ liệu nhạy cảm
TDE (Mã hóa dữ liệu minh bạch) cho SQL Server

📈 Tối ưu hóa hiệu suất
Indexes đã tạo:

IX_Users_CardNumber- Tăng tốc login
IX_Transactions_UserId- Tăng tốc query lịch sử

Kết nối gộp:

mssql library tự động quản lý connection pool
Reuse connections để tăng performance

Tối ưu hóa truy vấn:

SELECT chỉ các columns cần thiết
TOP N thay vì SELECT *
JOIN thay vì subqueries

🎓 Mục đích học tập
Project này giúp học:

✅ REST API với Node.js + Express
✅ SQL Server và T-SQL
✅ Xử lý giao dịch (BEGIN/COMMIT/ROLLBACK)
✅ Khóa ngoại và tính toàn vẹn tham chiếu
✅ Tối ưu hóa chỉ mục và truy vấn
✅ Truy vấn có tham số (ngăn chặn tấn công SQL injection)
✅ mẫu async/await
✅ Xử lý lỗi

📝 Tập lệnh NPM
bash
npm start          # Production server
npm run dev        # Development với nodemon
npm run seed       # Reset & seed database
🌐 Triển khai
Tùy chọn lưu trữ:

Dịch vụ ứng dụng Azure + Cơ sở dữ liệu Azure SQL
AWS EC2 + AWS RDS SQL Server
Heroku + ClearDB SQL

Biến môi trường cho sản xuất:
môi trườngNODE_ENV=production
PORT=80
DB_USER=your_user
DB_PASSWORD=your_password
DB_SERVER=your_server.database.windows.net
DB_NAME=ATM_System
📚 Tài liệu tham khảo

Tài liệu Node.js
Hướng dẫn Express.js
Gói mssql
Tài liệu SQL Server
Tài liệu tham khảo T-SQL

⭐ Ưu điểm SQL Server
✅ ACID Compliance - Đảm bảo tính toàn vẹn dữ liệu 
✅ Transaction Support - BEGIN TRAN, COMMIT, ROLLBACK 
✅ Foreign Keys - Tính toàn vẹn tham chiếu 
✅ Indexes - Tối ưu hóa hiệu suất 
✅ SSMS - Công cụ GUI mạnh mẽ để demo 
✅ Enterprise Ready - Có thể mở rộng lên production 
✅ Backup & Recovery - Công cụ tích hợp 
✅ Query Performance - Kế hoạch thực thi, thống kê
📞 Hỗ trợ
Gặp vấn đề? Kiểm tra:

SQL Server service đang chạy
Password trong .env đúng
TCP/IP được kích hoạt
Firewall cho phép port 1433
Xác thực SQL được bật

📄 Giấy phép
ISC License - Tự do sử dụng cho học tập

⭐ Demo cho thầy/cô
Điểm nhấn:

Mở SSMS → Hiển thị cấu trúc cơ sở dữ liệu
Giải thích lược đồ → Bảng, Khóa ngoại, Chỉ mục
Run queries realtime khi thực hiện giao dịch
Hiển thị giao dịch → BẮT ĐẦU TRAN, CAM KẾT, HOÀN LẠI
Hiệu suất → Kế hoạch thực hiện, chỉ số


Được phát triển bởi: Sinh viên ĐVG
Tech Stack: Node.js + Express + Microsoft SQL Server