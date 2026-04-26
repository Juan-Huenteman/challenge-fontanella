import { Column, CreateDateColumn, Entity, OneToMany, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Lawyer } from '../../lawyers/entities/lawyer.entity';
import { Expediente } from '../../expedientes/entities/expediente.entity';

export enum UserRole {
  ADMIN = 'ADMIN',
  USUARIO = 'USUARIO',
  ASOCIADO = 'ASOCIADO',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  passwordHash: string;

  @Column({ type: 'varchar', length: 32, default: UserRole.USUARIO })
  role: UserRole;

  @Column({ default: true })
  active: boolean;

  @Column({ length: 120, default: 'America/Argentina/Buenos_Aires' })
  preferredTimezone: string;

  @OneToOne(() => Lawyer, (l) => l.user)
  lawyerProfile: Lawyer | null;

  @OneToMany(() => Expediente, (e) => e.user)
  expedientes: Expediente[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
