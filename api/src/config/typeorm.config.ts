import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { User } from '../modules/users/entities/user.entity';

export const getTypeOrmConfig = (configService: ConfigService): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: configService.get<string>('database.host') || 'localhost',
  port: configService.get<number>('database.port') || 5432,
  username: configService.get<string>('database.username') || 'fucho',
  password: configService.get<string>('database.password') || 'fucho',
  database: configService.get<string>('database.name') || 'fucho',
  entities: [User],
  synchronize: configService.get<string>('NODE_ENV') === 'development',
  logging: configService.get<string>('NODE_ENV') === 'development',
});

export const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432', 10) || 5432,
  username: process.env.DATABASE_USER || 'fucho',
  password: process.env.DATABASE_PASSWORD || 'fucho',
  database: process.env.DATABASE_NAME || 'fucho',
  entities: [User],
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
});
