import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Expediente } from './expediente.entity';
import { Lawyer } from '../../lawyers/entities/lawyer.entity';

@Entity('expediente_actividades')
export class ExpedienteActividad {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  body: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => Expediente, (e) => e.actividades, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @ManyToOne(() => Lawyer, (l) => l.expedienteActividades, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'authorLawyerId' })
  authorLawyer: Lawyer;
}
