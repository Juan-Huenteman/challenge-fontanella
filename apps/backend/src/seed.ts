import { config } from 'dotenv';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { Lawyer } from './lawyers/entities/lawyer.entity';
import { Sede } from './sedes/entities/sede.entity';
import { Appointment } from './appointments/entities/appointment.entity';
import { AppointmentTypeEntity } from './appointments/entities/appointment-type.entity';
import { AppointmentStatusEntity } from './appointments/entities/appointment-status.entity';
import { ROLES } from './common/roles';
import { User } from './users/entities/user.entity';
import { Specialty } from './specialty/entities/specialty.entity';
import { ENTITIES_GLOB } from './typeorm-globs';

config();

const ds = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USER || 'legal',
  password: process.env.DB_PASS || 'legal',
  database: process.env.DB_NAME || 'legal_appointments',
  entities: [ENTITIES_GLOB],
  synchronize: false,
});

const WDAY_SCHED = {
  '1': [{ start: '09:00', end: '18:00' }],
  '2': [{ start: '09:00', end: '18:00' }],
  '3': [{ start: '09:00', end: '18:00' }],
  '4': [{ start: '09:00', end: '18:00' }],
  '5': [{ start: '09:00', end: '18:00' }],
  '6': [] as { start: string; end: string }[],
  '7': [] as { start: string; end: string }[],
};

type SeedLawyerDef = {
  loginEmail: string;
  password: string;
  firstName: string;
  lastName: string;
  profileEmail: string;
  country: string;
  city: string;
  timezone: string;
  sede: { name: string; address: string };
  specialtyNames: string[];
};

async function run() {
  await ds.initialize();
  const userRepo = ds.getRepository(User);
  const lawRepo = ds.getRepository(Lawyer);
  const appRepo = ds.getRepository(Appointment);
  const typeRepo = ds.getRepository(AppointmentTypeEntity);
  const statusRepo = ds.getRepository(AppointmentStatusEntity);
  const specRepo = ds.getRepository(Specialty);
  const sedeRepo = ds.getRepository(Sede);

  if ((await userRepo.count()) === 0) {
    const passwordHash = await bcrypt.hash('Admin123!', 10);
    await userRepo.save(
      userRepo.create({
        email: 'admin@legal.local',
        passwordHash,
        role: ROLES.ADMIN,
        active: true,
      })
    );
    // eslint-disable-next-line no-console
    console.log('Usuario admin: admin@legal.local / Admin123!');
  }

  const existing = await lawRepo.count();
  if (existing > 0) {
    // eslint-disable-next-line no-console
    console.log('Seed de abogados omitido: ya existen abogados');
    await ds.destroy();
    return;
  }

  const h = (password: string) => bcrypt.hash(password, 10);

  const resolveSpecs = async (names: string[]) => {
    const a: Specialty[] = [];
    for (const n of names) {
      const s = await specRepo.findOne({ where: { name: n } });
      if (s) a.push(s);
    }
    return a;
  };

  const makeSede = async (name: string, address: string, tz: string) => {
    const o = await sedeRepo.findOne({ where: { name } });
    if (o) return o;
    return sedeRepo.save(
      sedeRepo.create({ name, address, timezone: tz, workSchedule: WDAY_SCHED })
    );
  };

  const seedLawyer = async (def: SeedLawyerDef) => {
    const email = def.loginEmail.toLowerCase().trim();
    if (await userRepo.findOne({ where: { email } })) {
      throw new Error(`Usuario de seed duplicado: ${email}`);
    }
    const sede = await makeSede(def.sede.name, def.sede.address, def.timezone);
    const passwordHash = await h(def.password);
    const u = await userRepo.save(
      userRepo.create({
        email,
        passwordHash,
        role: ROLES.ASOCIADO,
        active: true,
      })
    );
    return lawRepo.save(
      lawRepo.create({
        firstName: def.firstName,
        lastName: def.lastName,
        email: def.profileEmail,
        country: def.country,
        city: def.city,
        timezone: def.timezone,
        sedeId: sede.id,
        userId: u.id,
        specialties: await resolveSpecs(def.specialtyNames),
      })
    );
  };

  const ar = await seedLawyer({
    loginEmail: 'asociado.ana@legal.local',
    password: 'Demo1234!',
    firstName: 'Ana',
    lastName: 'Fernández',
    profileEmail: 'ana.fernandez@bufete.ar',
    country: 'Argentina',
    city: 'Buenos Aires',
    timezone: 'America/Argentina/Buenos_Aires',
    sede: { name: 'Sede CABA (seed)', address: 'Av. Corrientes 1000' },
    specialtyNames: ['Penal', 'Familia y sucesiones', 'Civil y comercial'],
  });
  const uy = await seedLawyer({
    loginEmail: 'asociado.uy@legal.local',
    password: 'Demo1234!',
    firstName: 'Luis',
    lastName: 'Varela',
    profileEmail: 'luis.varela@lex.uy',
    country: 'Uruguay',
    city: 'Montevideo',
    timezone: 'America/Montevideo',
    sede: { name: 'Sede Montevideo (seed)', address: '18 de Julio 1200' },
    specialtyNames: ['Laboral', 'Civil y comercial'],
  });
  const es = await seedLawyer({
    loginEmail: 'asociado.es@legal.local',
    password: 'Demo1234!',
    firstName: 'Carmen',
    lastName: 'López',
    profileEmail: 'carmen.lopez@juridico.es',
    country: 'España',
    city: 'Madrid',
    timezone: 'Europe/Madrid',
    sede: { name: 'Sede Madrid (seed)', address: 'Calle Alcalá 20' },
    specialtyNames: ['Civil y comercial', 'Inmobiliario'],
  });
  const co = await seedLawyer({
    loginEmail: 'asociado.co@legal.local',
    password: 'Demo1234!',
    firstName: 'Juan',
    lastName: 'Pérez',
    profileEmail: 'juan.perez@abogados.co',
    country: 'Colombia',
    city: 'Bogotá',
    timezone: 'America/Bogota',
    sede: { name: 'Sede Bogotá (seed)', address: 'Carrera 7 # 71-21' },
    specialtyNames: ['Penal', 'Administrativo'],
  });

  const L = { ar, uy, es, co };

  if (!(await userRepo.findOne({ where: { email: 'cliente@legal.local' } }))) {
    await userRepo.save(
      userRepo.create({
        email: 'cliente@legal.local',
        passwordHash: await h('Demo1234!'),
        role: ROLES.USUARIO,
        active: true,
      })
    );
  }

  // eslint-disable-next-line no-console
  console.log(
    'Cuentas asociado (login): asociado.ana@, asociado.uy@, asociado.es@, asociado.co@ + @legal.local / Demo1234!'
  );

  const t = (y: number, m: number, d: number, h: number, min: number) =>
    new Date(Date.UTC(y, m - 1, d, h, min, 0, 0));

  const cliente = await userRepo.findOne({ where: { email: 'cliente@legal.local' } });
  const bookedBy = cliente ? cliente.id : null;

  const types = await typeRepo.find();
  const statuses = await statusRepo.find();
  const tid = (code: string) => {
    const x = types.find((t) => t.code === code);
    if (!x) throw new Error(`Seed: falta appointment_types.code=${code}`);
    return x.id;
  };
  const sid = (code: string) => {
    const x = statuses.find((s) => s.code === code);
    if (!x) throw new Error(`Seed: falta appointment_statuses.code=${code}`);
    return x.id;
  };

  await appRepo.save([
    {
      lawyerId: L.ar.id,
      clientName: 'María Gómez',
      clientEmail: 'maria@example.com',
      typeId: tid('PRESENTIAL'),
      statusId: sid('SCHEDULED'),
      startsAtUtc: t(2026, 5, 10, 14, 0),
      endsAtUtc: t(2026, 5, 10, 15, 0),
      notes: 'Primera consulta',
      bookedByUserId: bookedBy,
    },
    {
      lawyerId: L.ar.id,
      clientName: 'Pedro Ruiz',
      clientEmail: 'pedro@example.com',
      typeId: tid('VIDEO_CALL'),
      statusId: sid('COMPLETED'),
      startsAtUtc: t(2026, 4, 1, 16, 0),
      endsAtUtc: t(2026, 4, 1, 16, 30),
      notes: null,
      bookedByUserId: null,
    },
    {
      lawyerId: L.ar.id,
      clientName: 'Laura Soto',
      clientEmail: 'laura@example.com',
      typeId: tid('PHONE'),
      statusId: sid('CANCELLED'),
      startsAtUtc: t(2026, 4, 20, 18, 0),
      endsAtUtc: t(2026, 4, 20, 18, 45),
      notes: 'Cliente canceló',
      bookedByUserId: null,
    },
    {
      lawyerId: L.uy.id,
      clientName: 'Sofía Díaz',
      clientEmail: 'sofia@example.com',
      typeId: tid('VIDEO_CALL'),
      statusId: sid('SCHEDULED'),
      startsAtUtc: t(2026, 5, 12, 15, 0),
      endsAtUtc: t(2026, 5, 12, 16, 0),
      notes: null,
      bookedByUserId: bookedBy,
    },
    {
      lawyerId: L.uy.id,
      clientName: 'Diego Márquez',
      clientEmail: 'diego@example.com',
      typeId: tid('PRESENTIAL'),
      statusId: sid('SCHEDULED'),
      startsAtUtc: t(2026, 5, 2, 13, 30),
      endsAtUtc: t(2026, 5, 2, 14, 15),
      notes: 'Insumos y contrato',
      bookedByUserId: null,
    },
    {
      lawyerId: L.es.id,
      clientName: 'Elena Ortega',
      clientEmail: 'elena@example.com',
      typeId: tid('PRESENTIAL'),
      statusId: sid('COMPLETED'),
      startsAtUtc: t(2026, 3, 15, 9, 0),
      endsAtUtc: t(2026, 3, 15, 9, 45),
      notes: null,
      bookedByUserId: null,
    },
    {
      lawyerId: L.es.id,
      clientName: 'Miguel Santos',
      clientEmail: 'miguel@example.com',
      typeId: tid('PHONE'),
      statusId: sid('SCHEDULED'),
      startsAtUtc: t(2026, 5, 8, 8, 0),
      endsAtUtc: t(2026, 5, 8, 8, 30),
      notes: 'Seguimiento',
      bookedByUserId: null,
    },
    {
      lawyerId: L.co.id,
      clientName: 'Andrea Cárdenas',
      clientEmail: 'andrea@example.com',
      typeId: tid('VIDEO_CALL'),
      statusId: sid('SCHEDULED'),
      startsAtUtc: t(2026, 5, 20, 20, 0),
      endsAtUtc: t(2026, 5, 20, 21, 0),
      notes: 'Revisión de documentos',
      bookedByUserId: bookedBy,
    },
    {
      lawyerId: L.co.id,
      clientName: 'Ricardo Núñez',
      clientEmail: 'ricardo@example.com',
      typeId: tid('PRESENTIAL'),
      statusId: sid('CANCELLED'),
      startsAtUtc: t(2026, 4, 25, 16, 0),
      endsAtUtc: t(2026, 4, 25, 17, 0),
      notes: null,
      bookedByUserId: null,
    },
  ]);

  // eslint-disable-next-line no-console
  console.log('Seed completado. Abogados:', 4);
  await ds.destroy();
}

run().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
