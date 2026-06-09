import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
    Generated,
} from 'typeorm';
import {Length, IsDate, IsBoolean} from 'class-validator';
import {GymClassScheduleGroup} from './GymClassScheduleGroup';
import {GymClassWeeklySchedule} from './GymClassWeeklySchedule';
import {GymClassStatus} from "../../schema/gym-class/enum";
import {PaymentStatus} from "../../schema/root/enum";

@Entity({name: 'order_gym_classes'})
export class OrderGymClass extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'name', nullable: true })
    name: string;

    @Column({name: 'short_code'})
    @Length(1, 30)
    shortCode!: string;

    @Column('uuid', {name: 'customer_id'})
    @Index()
    customerId!: string;

    @JoinColumn({name: 'schedule_group_id', referencedColumnName: 'id'})
    @Column('uuid', {name: 'schedule_group_id'})
    @Index()
    scheduleGroupId!: string;

    @JoinColumn({name: 'schedule_id', referencedColumnName: 'id'})
    @Column('uuid', {name: 'schedule_id', nullable: true})
    @Index()
    scheduleId!: string;

    @Column('decimal', {name: 'amount', precision: 16, scale: 3, nullable: true})
    amount!: number;

    @Column({name: 'status', type: 'enum', enum: GymClassStatus, default: GymClassStatus.ACTIVE})
    status!: GymClassStatus;

    @Column({name: 'payment_status', type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING})
    paymentStatus!: PaymentStatus;

    @Column('date', {name: 'booked_for', nullable: true})
    @IsDate()
    bookedFor!: Date;

    @Column({name: 'booked_time', type: 'time', nullable: true})
    @Index()
    bookedTime!: string;

    @Column('uuid', {name: 'instructor_ids', array: true, nullable: true})
    @Index()
    instructorIds: string[] = [];

    @Column({name: 'duration', default: 0})
    @Index()
    duration?: number;

    @Column({name: 'just_booking', default: false})
    @IsBoolean()
    justBooking!: boolean;

    @Column('uuid', {name: 'gym_studio_id', nullable: true})
    @Index()
    gymStudioId!: string;

    @Column({name: 'is_private', nullable: false, default: false})
    isPrivate!: Boolean;

    @Column({nullable: true})
    message?: string;

    @Column({nullable: true})
    notes?: string;

    @Column('uuid', {name: 'payment_id', nullable: true})
    paymentId!: string;

    @Column({name: 'qr_code', nullable: true})
    @Length(1, 50)
    qrCode!: string;

    @Column({name: 'code', nullable: false})
    @Generated('uuid')
    code!: string;

    @Column({name: 'x_app_source', nullable: true})
    @Index()
    xAppSource?: string;

    @Column({name: 'x_app_version', nullable: true})
    xAppVersion?: string;

    @Column({name: 'x_app_os', nullable: true})
    xAppOs?: string;

    @Column('uuid', {name: 'sales_by', nullable: true})
    salesBy!: string;

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;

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

    @Column({name: 'group_batch_no', nullable: true})
    groupBatchNo?: string;

    /**
     * Relations
     */

    @ManyToOne(() => GymClassScheduleGroup, (scheduleGroup:GymClassScheduleGroup) => scheduleGroup.orders, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'schedule_group_id', referencedColumnName: 'id'})
    scheduleGroup!: GymClassScheduleGroup;

    @ManyToOne((type: any) => GymClassWeeklySchedule, (schedule:GymClassWeeklySchedule) => schedule.orders, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'schedule_id', referencedColumnName: 'id'})
    schedule!: GymClassWeeklySchedule;
}
  