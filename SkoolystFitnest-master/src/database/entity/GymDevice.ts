import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    BaseEntity,
    ManyToOne,
    JoinColumn,
    Index, CreateDateColumn, UpdateDateColumn
} from 'typeorm';
import { Gym } from './Gym';
import { GymDeviceStatus } from '../../schema/gym-device/enum';

@Entity({ name: 'gym_devices' })
export class GymDevice extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'device_id' })
    deviceId!: string;

    @JoinColumn({ name: 'gym_id' })
    @Column('uuid', { name: 'gym_id' })
    @Index()
    gymId!: string;

    @Column({default: GymDeviceStatus.ACTIVE})
    status!: GymDeviceStatus

    @Column('uuid', { name: 'created_by_id' })
    createdById!: string;

    @Column('uuid', { name: 'last_updated_by_id', nullable: true })
    lastUpdatedById!: string;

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
    @ManyToOne((type: any) => Gym, (gym: { gymDevices: any }) => gym.gymDevices, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'gym_id' })
    gym!: Gym;

}