import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    BaseEntity,
    JoinColumn,
    Index,
    CreateDateColumn,
    UpdateDateColumn,
} from 'typeorm';
import {IsInt, Length} from 'class-validator';
import {GymClassScheduleGroup} from './GymClassScheduleGroup';
import {DifficultyLevel, GymClassStatus} from "../../schema/gym-class/enum";

@Entity({name: 'modified_gym_class_schedule'})
export class ModifiedGymClassSchedule extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({name: 'schedule_group_id'})
    @Column('uuid', {name: 'schedule_group_id'})
    @Index()
    scheduleGroupId!: string;

    @JoinColumn({name: 'schedule_id', referencedColumnName: 'id'})
    @Column('uuid', {name: 'schedule_id', nullable: true})
    @Index()
    scheduleId!: string;

    @CreateDateColumn({
        type: 'date',
        default: null,
        name: 'modified_for_date',
        nullable: false,
    })
    @Index()
    modifiedForDate!: Date;

    @Column({name: 'modified_time', type: 'time', nullable: true})
    @Index()
    modifiedTime!: string;

    @Column({name: 'modified_close_time', type: 'time', nullable: true})
    @Index()
    modifiedCloseTime!: string;

    @Column({
        name: 'old_date',
    })
    @Length(1, 50)
    @Index()
    oldDate!: string;

    @Column({name: 'old_time', type: 'time', nullable: true})
    @Index()
    oldTime!: string;

    @Column({name: 'initial_date', nullable: true})
    @Length(1, 50)
    @Index()
    initialDate!: string;

    @Column({name: 'initial_time', type: 'time', nullable: true})
    @Index()
    initialTime!: string;

    @Column({name: 'duration', nullable: true})
    @Index()
    duration?: number;

    @Column({name: 'spots', default: 1})
    @IsInt()
    spots!: number;

    @Column('uuid', {name: 'gym_studio_id', nullable: true})
    @Index()
    gymStudioId!: string;

    @Column({
        name: 'difficulty_level',
        type: 'enum',
        enum: DifficultyLevel,
        default: DifficultyLevel.INTERMEDIATE,
        nullable: true
    })
    difficultyLevel!: DifficultyLevel;

    @Column('uuid', {name: 'instructor_ids', array: true, nullable: true})
    @Index()
    instructorIds: string[] = [];

    @Column({
        name: 'status',
        type: 'enum',
        enum: GymClassStatus,
        default: GymClassStatus.ACTIVE,
    })
    status!: GymClassStatus;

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

    @Column('uuid', {name: 'created_by_id', nullable: true})
    @Index()
    createdById!: string;

    // @ManyToOne(() => GymClassScheduleGroup, (gymClassScheduleGroup:GymClassScheduleGroup) => gymClassScheduleGroup.modifiedGymClassSchedule, {
    // 	nullable: false,
    // 	onDelete: 'CASCADE',
    // 	onUpdate: 'CASCADE',
    // })
    // @JoinColumn({ name: 'schedule_group_id', referencedColumnName: 'id' })
    // gymClassScheduleGroup!: GymClassScheduleGroup;
}
