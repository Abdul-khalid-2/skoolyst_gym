import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    ManyToOne,
    OneToMany,
    JoinColumn,
    Index,
} from 'typeorm';

import {IsBoolean, Length} from 'class-validator';
import {Service} from './Service';
import {Instructor} from './Instructor';
import {SessionContractStatus} from "../../schema/service/enum";
import {OrderPrivateCoachSession} from "./OrderPrivateCoachSession";
import {Admin} from "./Admin";
import {Customer} from "./Customer";
import {Gym} from "./Gym";

@Entity({name: 'session_contracts'})
export class SessionContract extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({name: 'instructor_id'})
    @Column('uuid', {name: 'instructor_id', nullable: true})
    @Index()
    instructorId!: string;

    @Column('uuid', {name: 'customer_id'})
    @Index()
    customerId!: string;

    @Column({
        name: 'start_date',
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        nullable: true,
    })
    startDate!: Date;

    @Column({
        name: 'end_date',
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        nullable: true,
    })
    endDate!: Date;

    @JoinColumn({name: 'service_id'})
    @Column('uuid', {name: 'service_id'})
    @Index()
    serviceId!: string;

    @JoinColumn({ name: 'gym_id' })
    @Column('uuid', { name: 'gym_id' })
    @Index()
    gymId!: string;

    @Column({
        name: 'status',
        type: 'enum',
        enum: SessionContractStatus,
        default: SessionContractStatus.ACTIVE,
    })
    status!: SessionContractStatus;

    @Column({name: 'is_paid', default: false})
    @IsBoolean()
    isPaid!: boolean;

    @Column({name: 'is_purchased', default: false})
    @IsBoolean()
    isPurchased!: boolean;

    @Column('decimal', {name: 'pending_amount', precision: 16, scale: 3, nullable: true, default: 0.0})
    pendingAmount?: number;

    @Column({type: 'integer', name: 'session_duration', default: 0})
    sessionDuration!: number;

    @Column({type: 'integer', name: 'total_sessions', default: 1})
    totalSessions!: number;

    @Column('decimal', {name: 'total_cost', nullable: true, precision: 16, scale: 3, default: 0.0})
    totalCost!: number;

    @Column({type: 'integer', name: 'group_number', default: 0, nullable: true})
    groupNumber: number;

    @Column({nullable: true})
    @Length(1, 1000)
    note!: string;

    @Column({name: 'source', default: 'ADMIN_PLATFORM'})
    @Length(1, 30)
    source!: string;

    @Column('uuid', {name: 'created_by_id'})
    @Index()
    createdById!: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    @Index()
    lastUpdatedById: string;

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

    @Column({name: 'is_service_pack', nullable: true})
    @IsBoolean()
    isServicePack: boolean;

    @Column({name: 'user_service_pack', nullable: true})
    userServicePack?: string;

    @Column({name: 'member_ids', type: 'simple-array', nullable: true})
    memberIds?: string[];

    /**
     * Relations
     */
    @ManyToOne((type: any) => Service, (service: any) => service.contracts, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'service_id', referencedColumnName: 'id'})
    service!: Service;

    @ManyToOne(() => Gym)
    @JoinColumn({name: 'gym_id'})
    gym: Gym;

    @ManyToOne((type: any) => Customer, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'customer_id', referencedColumnName: 'id'})
    customer!: Customer;

    @ManyToOne(() => Instructor, (instructor: any) => instructor.contracts, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })

    @JoinColumn({name: 'instructor_id', referencedColumnName: 'id'})
    instructor!: Instructor;

    @OneToMany(() => OrderPrivateCoachSession, (sessions: any) => sessions.sessionContract)
    sessions?: OrderPrivateCoachSession[];

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;
}
