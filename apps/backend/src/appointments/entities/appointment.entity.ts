import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { Expediente } from '../../expedientes/entities/expediente.entity';
import { Lawyer } from '../../lawyers/entities/lawyer.entity';
import { User } from '../../users/entities/user.entity';
import { AppointmentStatusEntity } from './appointment-status.entity';
import { AppointmentTypeEntity } from './appointment-type.entity';

@Index('IDX_appointment_lawyerId', ['lawyerId'])
@Index('IDX_appointment_startsAtUtc', ['startsAtUtc'])
@Index('IDX_appointment_endsAtUtc', ['endsAtUtc'])
@Index('IDX_appointment_statusId', ['statusId'])
@Index('IDX_appointment_conflict_search', [
  'lawyerId',
  'startsAtUtc',
  'endsAtUtc',
  'statusId',
])
@Entity('appointments')
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  lawyerId: string;

  @Column()
  clientName: string;

  @Column()
  clientEmail: string;

  @Column('uuid')
  typeId: string;

  @Column('uuid')
  statusId: string;

  @ManyToOne(() => AppointmentTypeEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'typeId' })
  appointmentType: AppointmentTypeEntity;

  @ManyToOne(() => AppointmentStatusEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'statusId' })
  appointmentStatus: AppointmentStatusEntity;

  @Column({ type: 'timestamptz' })
  startsAtUtc: Date;

  @Column({ type: 'timestamptz' })
  endsAtUtc: Date;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column('uuid', { nullable: true })
  bookedByUserId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'bookedByUserId' })
  bookedBy: User | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @Column('uuid', { nullable: true })
  expedienteId: string | null;

  @ManyToOne(() => Expediente, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente | null;

  @ManyToOne(() => Lawyer, (l) => l.appointments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lawyerId' })
  lawyer: Lawyer;
}
