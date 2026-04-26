import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('appointment_types')
export class AppointmentTypeEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 64, unique: true })
  code: string;

  @Column({ type: 'text', nullable: true })
  label: string | null;

  @Column({ name: 'sortOrder', type: 'int', default: 0 })
  sortOrder: number;
}
