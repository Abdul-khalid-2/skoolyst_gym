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
import { Length } from 'class-validator';
import { Gym } from './Gym';

@Entity({ name: 'gym_studios' })
export class GymStudio extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({ name: 'gym_id' })
    @Column('uuid', { name: 'gym_id' })
    @Index()
    gymId!: string;

    @Column()
    @Length(1, 255)
    name!: string;

    @Column({ name: 'integer', default: 1 })
    spots!: number;

    @Column()
    status!: string;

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
    @ManyToOne((type: any) => Gym, (gym:Gym) => gym.studios, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'gym_id' })
    gym!: Gym;
}