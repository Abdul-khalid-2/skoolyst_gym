import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    BaseEntity,
    Unique,
    CreateDateColumn
} from 'typeorm';
import { Customer } from './Customer';
import { Admin } from './Admin';
import { Gym } from './Gym';
import {GymQrSessionState, GymQrSessionType} from "../../schema/gym-qr-session/interface";

@Entity({ name: 'gym_qr_sessions' })
@Unique("unique_admin_gym_qr_session", ["adminId", "gymId", "bioDate"])
@Unique("unique_customer_gym_qr_session", ["customerId", "gymId", "bioDate"])
export class GymQrSession extends BaseEntity{
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'customer_id', nullable: true })
    customerId?: string;

    @Column({ name: 'admin_id', nullable: true })
    adminId?: string;

    @Column({type: 'enum', enum: GymQrSessionState, name: 'state', default: GymQrSessionState.CHECK_IN})
    state: GymQrSessionState;

    @Column({type: 'enum', enum: GymQrSessionType, name: 'type'})
    type: GymQrSessionType;

    @Column('uuid',{ name: 'gym_id' })
    gymId: string;

    @Column('date', {name: 'bio_date'})
    bioDate: Date;

    @Column('time', { name: 'check_in', nullable: true })
    checkIn: string;

    @Column('time', { name: 'check_out', nullable: true })
    checkOut: string;

    @Column('time', { name: 'overtime_in', nullable: true })
    overtimeIn: string;

    @Column('time', { name: 'overtime_out', nullable: true })
    overtimeOut: string;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    /**
     * Relations
     */
    @ManyToOne(() => Customer)
    @JoinColumn({ name: 'customer_id' })
    customer: Customer;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'admin_id' })
    admin: Admin;

    @ManyToOne(() => Gym)
    @JoinColumn({ name: 'gym_id' })
    gym: Gym;
}
