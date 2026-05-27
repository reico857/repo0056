import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const saltRounds = 10;
  const defaultPassword = 'password123';
  const hashedPassword = await bcrypt.hash(defaultPassword, saltRounds);

  console.log('Seeding database...');

  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: hashedPassword,
      role: Role.ADMIN,
    },
  });

  const adminEmployee = await prisma.employee.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      name: '系统管理员',
      employeeNumber: 'EMP-0001',
      department: '系统部',
      position: '管理员',
    },
  });

  await prisma.sensitiveProfile.upsert({
    where: { employeeId: adminEmployee.id },
    update: {},
    create: {
      employeeId: adminEmployee.id,
      bankCardNumber: '6222021234567890001',
      bankName: '中国工商银行',
      idCardNumber: '110101199001011234',
      phoneNumber: '13800138001',
    },
  });

  const financeUser = await prisma.user.upsert({
    where: { username: 'finance' },
    update: {},
    create: {
      username: 'finance',
      password: hashedPassword,
      role: Role.FINANCE,
    },
  });

  const financeEmployee = await prisma.employee.upsert({
    where: { userId: financeUser.id },
    update: {},
    create: {
      userId: financeUser.id,
      name: '张财务',
      employeeNumber: 'EMP-0002',
      department: '财务部',
      position: '财务主管',
    },
  });

  await prisma.sensitiveProfile.upsert({
    where: { employeeId: financeEmployee.id },
    update: {},
    create: {
      employeeId: financeEmployee.id,
      bankCardNumber: '6222021234567890002',
      bankName: '中国建设银行',
      idCardNumber: '110101199001011235',
      phoneNumber: '13800138002',
    },
  });

  const employeeUser = await prisma.user.upsert({
    where: { username: 'employee' },
    update: {},
    create: {
      username: 'employee',
      password: hashedPassword,
      role: Role.EMPLOYEE,
    },
  });

  const employeeEmployee = await prisma.employee.upsert({
    where: { userId: employeeUser.id },
    update: {},
    create: {
      userId: employeeUser.id,
      name: '李员工',
      employeeNumber: 'EMP-0003',
      department: '研发部',
      position: '高级工程师',
    },
  });

  await prisma.sensitiveProfile.upsert({
    where: { employeeId: employeeEmployee.id },
    update: {},
    create: {
      employeeId: employeeEmployee.id,
      bankCardNumber: '6222021234567890003',
      bankName: '招商银行',
      idCardNumber: '110101199001011236',
      phoneNumber: '13800138003',
    },
  });

  console.log('Database seeded successfully!');
  console.log('');
  console.log('Test accounts:');
  console.log('  - Admin:    username=admin,    password=password123');
  console.log('  - Finance:  username=finance,  password=password123');
  console.log('  - Employee: username=employee, password=password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
