import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToOne,
  ManyToMany,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Appointment } from '../../appointments/entities/appointment.entity';
import { Specialty } from '../../specialty/entities/specialty.entity';
import { Expediente } from '../../expedientes/entities/expediente.entity';
import { ExpedienteActividad } from '../../expedientes/entities/expediente-actividad.entity';
import { Sede } from '../../sedes/entities/sede.entity';

@Entity('lawyers')
export class Lawyer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ unique: true })
  email: string;

  @Column()
  country: string;

  @Column()
  city: string;

  @Column()
  timezone: string;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column('uuid', { nullable: true })
  sedeId: string | null;

  @Column('uuid')
  userId: string;

  @ManyToOne(() => Sede, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'sedeId' })
  sede: Sede | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @OneToOne(() => User, (u) => u.lawyerProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToMany(() => Specialty, (s) => s.lawyers, { cascade: true })
  @JoinTable({
    name: 'lawyer_specialties',
    joinColumn: { name: 'lawyerId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'specialtyId', referencedColumnName: 'id' },
  })
  specialties: Specialty[];

  @OneToMany(() => Appointment, (a) => a.lawyer, { onDelete: 'CASCADE' })
  appointments: Appointment[];

  @ManyToMany(() => Expediente, (e) => e.lawyers)
  expedientes: Expediente[];

  @OneToMany(() => ExpedienteActividad, (a) => a.authorLawyer)
  expedienteActividades: ExpedienteActividad[];
}
