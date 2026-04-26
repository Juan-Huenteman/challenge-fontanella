import { Entity, Column, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Lawyer } from '../../lawyers/entities/lawyer.entity';

@Entity('specialties')
export class Specialty {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 80 })
  name: string;

  @ManyToMany(() => Lawyer, (l) => l.specialties)
  lawyers: Lawyer[];
}
