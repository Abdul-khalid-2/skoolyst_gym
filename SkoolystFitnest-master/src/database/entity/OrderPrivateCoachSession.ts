import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
    ManyToOne,
    JoinColumn,
    Index,
    Generated,
} from 'typeorm';
import {Length, IsDate} from 'class-validator';
// @ts-ignore
import {PrivateCoachSessionStatus} from '../../schema/instructor-session/enum';
import {SessionContract} from './SessionContract';
import {AttendSession} from './AttendSession';
import {Instructor} from './Instructor';
import {Service} from './Service';
import {Customer} from "./Customer";

@Entity({name: 'order_private_coach_sessions'})
export class OrderPrivateCoachSession extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({name: 'order_private_coach_id'})
    @Column('uuid', {name: 'order_private_coach_id'})
    @Index()
    orderPrivateCoachId!: string;

    @JoinColumn({name: 'session_contract_id'})
    @Column('uuid', {name: 'session_contract_id'})
    @Index()
    sessionContractId!: string;

    @Column('uuid', {name: 'customer_id'})
    @Index()
    customerId!: string;

    @JoinColumn({name: 'instructor_id'})
    @Column('uuid', {name: 'instructor_id', nullable: true})
    @Index()
    instructorId!: string;

    @Column('date', {name: 'session_date', nullable: true})
    @IsDate()
    sessionDate!: Date;

    @Column({name: 'rating_score', type: 'float', default: 0.0, nullable: true})
    ratingScore!: number;

    @Column('uuid', {name: 'service_id'})
    @Index()
    serviceId!: string;

    @Column('uuid', {name: 'gym_studio_id', nullable: true})
    gymStudioId!: string;

    @Column({name: 'open_time', type: 'time', nullable: true})
    openTime!: string | null;

    @Column({name: 'open_duration', type: 'text', nullable: true})
    openDuration?: number | null;

    @Column('decimal', {name: 'amount', precision: 16, scale: 3})
    amount!: number;

    @Column({name: 'status', type: 'enum', enum: PrivateCoachSessionStatus, default: PrivateCoachSessionStatus.ACTIVE})
    status!: PrivateCoachSessionStatus;

    @Column({name: 'code', nullable: false})
    @Generated('uuid')
    code!: string;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    /**
     * DB last update time.
     */
    @UpdateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        onUpdate: 'CURRENT_TIMESTAMP(6)',
        name: 'updated_at',
    })
    updatedAt!: Date;

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;

    /**
     * Relations
     */

    @OneToMany((type) => AttendSession, (attendedSession) => attendedSession.orderPrivateCoachSession)
    attendedSession?: AttendSession[];

    @ManyToOne((type: any) => SessionContract, (sessionContract: any) => sessionContract.sessions, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'session_contract_id', referencedColumnName: 'id'})
    sessionContract!: SessionContract;

    @ManyToOne((type: any) => Instructor, (instructor: any) => instructor.contracts, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'instructor_id', referencedColumnName: 'id'})
    instructor!: Instructor;

    @ManyToOne((type: any) => Service, (service: any) => service.orderPrivateCoachSessions, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'service_id', referencedColumnName: 'id'})
    service!: Service;

    @ManyToOne(() => Customer)
    @JoinColumn({name: 'customer_id'})
    customer: Customer;
}
