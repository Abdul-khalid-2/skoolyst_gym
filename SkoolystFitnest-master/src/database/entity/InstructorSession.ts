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
} from 'typeorm';
import {IsInt, IsBoolean, Min, Max} from 'class-validator';
import {Instructor} from './Instructor';

@Entity({name: 'instructor_sessions'})
export class InstructorSession extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({name: 'instructor_id'})
    @Column('uuid', {name: 'instructor_id'})
    @Index()
    instructorId!: string;

    @Column()
    @IsInt()
    @Min(1)
    @Max(7)
    day!: number;

    @Column({name: 'open_time', type: 'time', nullable: true})
    openTime!: string | null;

    @Column({name: 'open_duration', type: 'text', nullable: true})
    openDuration?: number | null;

    @Column({name: 'open_all_day', default: false})
    @IsBoolean()
    openAllDay!: boolean;

    @Column({name: 'close_all_day', default: false})
    @IsBoolean()
    closeAllDay!: boolean;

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

    /**
     * Relations
     */

    @ManyToOne((type: any) => Instructor, (instructor: { sessions: any }) => instructor.sessions, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'instructor_id'})
    instructor!: Instructor;
}
