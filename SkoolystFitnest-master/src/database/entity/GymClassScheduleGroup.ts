import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
    Index,
    ManyToOne,
    JoinColumn,
    Generated,
} from 'typeorm';

import {GymClassWeeklySchedule} from './GymClassWeeklySchedule';
import {GymClass} from './GymClass';
import {IsBoolean, IsInt, IsNumber} from 'class-validator';
import {OrderGymClass} from './OrderGymClass';
import {OrderGymClassAllotment} from './OrderGymClassAllotment';
import {GymClassMembershipPrices} from './GymClassMembershipPrices';
import {Age} from './root/Age';
import {DifficultyLevel, GymClassPricingType, GymClassStatus} from "../../schema/gym-class/enum";
import {GenderType} from "./root/enums";
import {Gym} from "./Gym";
import {Admin} from "./Admin";

@Entity({name: 'gym_class_schedule_group'})
export class GymClassScheduleGroup extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({
        name: 'status',
        type: 'enum',
        enum: GymClassStatus,
        default: GymClassStatus.ACTIVE,
    })
    status!: GymClassStatus;

    @JoinColumn({name: 'gym_class_id'})
    @Column('uuid', {name: 'gym_class_id'})
    @Index()
    gymClassId!: string;

    @JoinColumn({name: 'gym_id'})
    @Column('uuid', {name: 'gym_id', nullable: false})
    @Index()
    gymId: string;

    @CreateDateColumn({
        type: 'date',
        default: null,
        name: 'start_date',
        nullable: true,
    })
    startDate!: Date;

    @CreateDateColumn({
        type: 'date',
        name: 'end_date',
        nullable: true,
    })
    endDate!: Date;

    @Column({name: 'duration', default: 0})
    @IsNumber()
    duration!: number;

    @Column({name: 'spots', default: 1})
    @IsInt()
    spots!: number;

    @Column({name: 'drop_in_client', default: false})
    @IsBoolean()
    @Index()
    dropInClient!: boolean;

    @Column({name: 'gym_member_client', default: false})
    @IsBoolean()
    @Index()
    gymMemberClient!: boolean;

    @Column({
        name: 'pricing_type',
        type: 'enum',
        enum: GymClassPricingType,
        nullable: true
    })
    pricingType!: GymClassPricingType;

    @Column('decimal', {name: 'drop_in_client_price', precision: 16, scale: 2, default: 0})
    dropInClientPrice!: number;

    @Column('decimal', {name: 'gym_member_client_price', precision: 16, scale: 2, default: 0})
    gymMemberClientPrice!: number;

    @Column({name: 'estimated_calories_burnt', nullable: true})
    estimatedCaloriesBurnt?: string;

    @Column({name: 'is_private', nullable: false, default: false})
    isPrivate!: Boolean;

    @Column({name: 'rating_score', type: 'float', default: 0.0})
    ratingScore!: number;

    @Column({name: 'code', nullable: false})
    @Generated('uuid')
    code!: string;

    @Column({name: 'qr_code_updated_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP(6)', nullable: true})
    qrCodeUpdatedAt!: Date;

    @Column({name: 'no_of_comments', default: 0})
    @IsInt()
    noOfComments!: number;

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;

    @Column({
        name: 'gender',
        type: 'enum',
        enum: GenderType,
        default: GenderType.ANY,
        nullable: true,
    })
    gender!: GenderType;

    @Column({name: 'sent_notification', default: false})
    @IsBoolean()
    sentNotification!: boolean;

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

    @Column('uuid', {name: 'created_by_id'})
    @Index()
    createdById!: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    @Index()
    lastUpdatedById: string;

    /**
     * Relations
     */
    @ManyToOne(() => Gym, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'gym_id', referencedColumnName: 'id'})
    gym!: Gym;

    @OneToMany(() => GymClassWeeklySchedule, (schedule:GymClassWeeklySchedule) => schedule.gymClassScheduleGroup)
    schedule?: GymClassWeeklySchedule[];

    @ManyToOne(() => GymClass, (gymClass: any) => gymClass.scheduleGroup, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'gym_class_id'})
    gymClass!: GymClass;

    @OneToMany((type) => OrderGymClass, (orders) => orders.scheduleGroup)
    orders?: OrderGymClass[];

    @OneToMany((type) => OrderGymClassAllotment, (gymClassAllotment) => gymClassAllotment.scheduleGroup)
    gymClassAllotment?: OrderGymClassAllotment[];

    @OneToMany((type) => GymClassMembershipPrices, (membershipPrices) => membershipPrices.scheduleGroup)
    gymClassMembershipPrices?: GymClassMembershipPrices[];

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;

    // @OneToMany((type) => ModifiedGymClassSchedule, (deletedGymClass) => deletedGymClass.gymClassScheduleGroup)
    // deletedGymClass?: ModifiedGymClassSchedule[];
}
  