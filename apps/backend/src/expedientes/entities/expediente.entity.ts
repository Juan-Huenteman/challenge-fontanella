import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Lawyer } from '../../lawyers/entities/lawyer.entity';
import { ExpedienteActividad } from './expediente-actividad.entity';

@Entity('expedientes')
export class Expediente {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (u) => u.expedientes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @ManyToMany(() => Lawyer, (l) => l.expedientes, { cascade: false })
  @JoinTable({
    name: 'expediente_lawyers',
    joinColumn: { name: 'expedienteId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'lawyerId', referencedColumnName: 'id' },
  })
  lawyers: Lawyer[];

  @OneToMany(() => ExpedienteActividad, (a) => a.expediente, { cascade: true })
  actividades: ExpedienteActividad[];
}
