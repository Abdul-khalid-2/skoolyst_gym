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
    OneToMany,
} from 'typeorm';
import {IsInt, IsBoolean, Min, Max, IsDate} from 'class-validator';
import {GymClassScheduleGroup} from './GymClassScheduleGroup';
import {OrderGymClass} from './OrderGymClass';
import {OrderGymClassAllotment} from './OrderGymClassAllotment';
import {DifficultyLevel} from "../../schema/gym-class/enum";
import {GenderType} from "./root/enums";

@Entity({name: 'gym_class_weekly_schedule'})
export class GymClassWeeklySchedule extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({name: 'schedule_group_id'})
    @Column('uuid', {name: 'schedule_group_id'})
    @Index()
    scheduleGroupId!: string;

    @Column()
    @IsInt()
    @Min(1)
    @Max(7)
    day!: number;

    @Column({name: 'open_time', type: 'time', nullable: true})
    openTime!: string;

    @Column({name: 'close_time', type: 'time', nullable: true})
    closeTime!: string;

    @Column({name: 'duration', nullable: true})
    @Index()
    duration?: number;

    @Column({name: 'close_all_day', default: false})
    @IsBoolean()
    @Index()
    closeAllDay!: boolean;

    @Column({name: 'is_private', nullable: false, default: false})
    isPrivate!: boolean;

    @Column('uuid', {name: 'gym_studio_id', nullable: true})
    @Index()
    gymStudioId: string;

    @Column({
        name: 'difficulty_level',
        type: 'enum',
        nullable: true,
        enum: DifficultyLevel,
        default: DifficultyLevel.INTERMEDIATE,
    })
    difficultyLevel: DifficultyLevel;

    @Column({
        name: 'gender',
        type: 'enum',
        enum: GenderType,
        default: GenderType.MALE,
        nullable: true,
    })
    gender!: GenderType;

    @Column({name: 'spots', default: 1})
    @IsInt()
    spots!: number;

    @Column('uuid', {name: 'instructor_ids', array: true, nullable: true})
    @Index()
    instructorIds: string[] = [];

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

    @Column('date', {name: 'deleted_at', nullable: true})
    @IsDate()
    deletedAt?: Date;

    @Column({name: 'is_imported', default: false})
    isImported!: Boolean;

    /**
     * Relations
     */

    @ManyToOne(() => GymClassScheduleGroup, (gymClassScheduleGroup: any) => gymClassScheduleGroup.schedule, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'schedule_group_id'})
    gymClassScheduleGroup!: GymClassScheduleGroup;

    @OneToMany((type) => OrderGymClass, (orders) => orders.schedule)
    orders?: OrderGymClass[];

    @OneToMany((type) => OrderGymClassAllotment, (gymClassAllotment) => gymClassAllotment.schedule)
    gymClassAllotment?: OrderGymClassAllotment[];
}
  