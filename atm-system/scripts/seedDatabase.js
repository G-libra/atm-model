const { connectDB, initDatabase } = require('../config/database');

const seedData = async () => {
  try {
    console.log('🌱 Bắt đầu seed database...\n');
    
    // Kết nối và khởi tạo schema
    const pool = await connectDB();
    await initDatabase();
    
    // Xóa dữ liệu cũ
    await pool.request().query('DELETE FROM Transactions');
    await pool.request().query('DELETE FROM Users');
    console.log('🗑️  Đã xóa dữ liệu cũ\n');
    
    // Dữ liệu người dùng mẫu
    const users = [
      {
        cardNumber: '123456',
        pin: '1234',
        name: 'Nguyễn Văn A',
        balance: 5000000,
        email: 'nguyenvana@email.com',
        phone: '0912345678'
      },
      {
        cardNumber: '654321',
        pin: '4321',
        name: 'Trần Thị B',
        balance: 2000000,
        email: 'tranthib@email.com',
        phone: '0987654321'
      },
      {
        cardNumber: '111111',
        pin: '1111',
        name: 'Lê Văn C',
        balance: 10000000,
        email: 'levanc@email.com',
        phone: '0901111111'
      },
      {
        cardNumber: '222222',
        pin: '2222',
        name: 'Phạm Thị D',
        balance: 3500000,
        email: 'phamthid@email.com',
        phone: '0902222222'
      }
    ];
    
    // Insert users
    console.log('👥 Tạo tài khoản người dùng:\n');
    console.log('═'.repeat(80));
    
    for (const user of users) {
      await pool.request()
        .input('cardNumber', user.cardNumber)
        .input('pin', user.pin)
        .input('name', user.name)
        .input('balance', user.balance)
        .input('email', user.email)
        .input('phone', user.phone)
        .query(`
          INSERT INTO Users (CardNumber, Pin, Name, Balance, Email, Phone)
          VALUES (@cardNumber, @pin, @name, @balance, @email, @phone)
        `);
      
      console.log(`✅ ${user.name.padEnd(20)} | Thẻ: ${user.cardNumber} | PIN: ${user.pin} | Số dư: ${user.balance.toLocaleString('vi-VN')} VNĐ`);
    }
    
    console.log('═'.repeat(80));
    console.log(`\n🎉 Seed thành công! Đã tạo ${users.length} tài khoản.\n`);
    
    // Đóng connection
    await pool.close();
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Lỗi seed database:', error.message);
    process.exit(1);
  }
};

seedData();