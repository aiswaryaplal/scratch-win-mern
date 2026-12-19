import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

if (!process.env.MONGO_URI) {
  throw new Error('MONGO_URI is missing');
}

await mongoose.connect(process.env.MONGO_URI);

const users = [
  {
    name: 'Administrator',
    email: 'admin@scratchwin.com',
    password: 'Admin@123',
    role: 'ADMIN'
  },
  {
    name: 'Counter Staff',
    email: 'counter@scratchwin.com',
    password: 'Counter@123',
    role: 'COUNTER'
  }
];

for (const u of users) {
  const hashedPassword = await bcrypt.hash(u.password, 10);

  await User.findOneAndUpdate(
    { email: u.email },
    {
      name: u.name,
      email: u.email,
      password: hashedPassword,
      role: u.role,
      active: true
    },
    { upsert: true, new: true, runValidators: true }
  );
}

console.log('Demo users updated successfully!');
await mongoose.disconnect();