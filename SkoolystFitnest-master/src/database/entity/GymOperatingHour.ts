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
import { IsInt, IsBoolean, Min, Max } from 'class-validator';
import { Admin } from './Admin';
import { Gym } from './Gym';

@Entity({ name: 'gym_operating_hours' })
export class GymOperatingHour extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({ name: 'gym_id' })
    @Column('uuid', { name: 'gym_id' })
    @Index()
    gymId!: string;

    @Column()
    @IsInt()
    @Min(1)
    @Max(7)
    day!: number;

    @Column({ name: 'open_time', type: 'text', nullable: true })
    openTime!: string | null;

    @Column({ name: 'open_duration', type: 'text', nullable: true })
    openDuration?: number | null;

    @Column({ name: 'open_all_day', default: false })
    @IsBoolean()
    openAllDay!: boolean;

    @Column({ name: 'close_all_day', default: false })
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

    @JoinColumn({ name: 'created_by_id' })
    @Column('uuid', { name: 'created_by_id' })
    @Index()
    createdById!: string;

    @JoinColumn({ name: 'last_updated_by_id' })
    @Column('uuid', { name: 'last_updated_by_id' })
    @Index()
    lastUpdatedById!: string;

    /**
     * Relations
     */
    @ManyToOne((type: any) => Gym, (gym:Gym) => gym.operatingHours, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'gym_id' })
    gym!: Gym;

    @JoinColumn({ name: 'created_by_id' })
    createdBy!: Admin;
}