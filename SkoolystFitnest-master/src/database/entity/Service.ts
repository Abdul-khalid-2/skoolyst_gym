import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    Index, JoinColumn, ManyToOne
} from 'typeorm';

import {ServiceType, ServiceSiteType} from "../../schema/service/enum";
import {IsBoolean, IsFQDN, Length} from 'class-validator';
import {Brand} from './Brand';
import {GenderType, Status} from "./root/enums";
import {Admin} from "./Admin";

@Entity({name: 'services'})
export class Service extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({length: 50})
    @Length(1, 50)
    name!: string;

    @Column()
    @Length(1, 100)
    code!: string;

    @Column({name: 'description', nullable: true})
    description?: string;

    @Column({type: 'text', array: true, nullable: true})
    benefits?: string[];

    @Column({
        name: 'package_features',
        type: 'text',
        array: true,
        default: ["Free Date & Time Changing", "Free Cancellation", "Multiple Appointments"]
    })
    packageFeatures!: string[];

    @Column('decimal', {name: 'extra_cost', nullable: true, precision: 16, scale: 2, default: 0.0})
    extraCost!: number;

    @Column('decimal', {name: 'price_per_session', nullable: true, precision: 16, scale: 2, default: 0.0})
    pricePerSession!: number;

    @Column('decimal', {name: 'total_cost', nullable: true, precision: 16, scale: 2, default: 0.0})
    totalCost!: number;

    @Column({type: 'integer', name: 'service_validity', default: 30})
    serviceValidity!: number; // Validity in days

    @Column({type: 'float', name: 'cancellation_time_days', default: 0.0})
    cancellationTimeDays!: number;

    @Column({type: 'float', name: 'cancellation_time_hours', default: 0.0})
    cancellationTimeHours!: number;

    @Column({type: 'float', name: 'cancellation_time_min', default: 0.0})
    cancellationTimeMin!: number;

    @Column({type: 'float', name: 'off_amount', default: 0.0})
    offAmount!: number;

    @Column({
        name: 'status',
        type: 'enum',
        enum: Status,
        default: Status.ACTIVE,
    })
    status!: Status;

    @Column({
        name: 'service_type',
        type: 'enum',
        enum: ServiceType,
        default: ServiceType.SINGLE_SESSION,
    })
    serviceType!: ServiceType;

    @Column({type: 'integer', name: 'session_duration', default: 0})
    sessionDuration!: number;

    @Column({type: 'integer', name: 'total_sessions', default: 1})
    totalSessions!: number;

    @Column({type: 'integer', name: 'group_number', default: 0})
    groupNumber?: number;

    @Column({name: 'is_bookable', default: true})
    @IsBoolean()
    isBookable!: boolean;

    @Column({name: 'commissionable', default: true, nullable: true})
    @IsBoolean()
    commissionable!: boolean;

    @Column('uuid', {name: 'brand_id', nullable: true})
    @Index()
    brandId!: string;

    @Column('uuid', {name: 'service_category_ids', array: true, nullable: true})
    @Index()
    serviceCategoryIds: string[] = [];

    @Column({
        name: 'session_site_type',
        type: 'enum',
        enum: ServiceSiteType,
        default: ServiceSiteType.ONSITE,
    })
    sessionSiteType!: ServiceSiteType;

    @Column({name: 'online_link', nullable: true})
    @IsFQDN()
    onlineLink?: string;

    @Column({
        name: 'gender',
        type: 'enum',
        enum: GenderType,
        nullable: true,
    })
    gender!: GenderType;

    @Column({type: 'boolean', name: 'service_pack', nullable: true, default: true})
    servicePack?: boolean;

    @Column('uuid', {name: 'created_by_id', nullable: false})
    @Index()
    createdById!: string;

    @Column('uuid', {name: 'last_updated_by', nullable: true})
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

    /**
     * Relations
     */
    @ManyToOne(() => Brand)
    @JoinColumn({name: 'brand_id', referencedColumnName: 'id'})
    brand!: Brand;

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'created_by_id', referencedColumnName: 'id'})
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'last_updated_by_id', referencedColumnName: 'id'})
    lastUpdatedBy!: Admin;
}
