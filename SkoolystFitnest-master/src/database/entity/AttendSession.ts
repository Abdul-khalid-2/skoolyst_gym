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
    Unique
} from 'typeorm';
import {PTSessionAttendStatus} from '../../schema/attend-session/enum';
import {OrderPrivateCoachSession} from './OrderPrivateCoachSession';

@Entity({name: 'attend_sessions'})
@Unique("unique_customer_session", ["customerId", "orderPrivateCoachSessionId"])
export class AttendSession extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column('uuid', {name: 'customer_id'})
    @Index()
    customerId!: string;

    @JoinColumn({name: 'order_private_coach_session_id'})
    @Column('uuid', {name: 'order_private_coach_session_id'})
    @Index()
    orderPrivateCoachSessionId!: string;

    @Column({name: 'status', type: 'enum', enum: PTSessionAttendStatus, default: PTSessionAttendStatus.ATTENDED})
    status!: PTSessionAttendStatus;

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
    @ManyToOne(
        (type: any) => OrderPrivateCoachSession,
        (orderPrivateCoachSession: { attendedSession: any }) => orderPrivateCoachSession.attendedSession,
        {
            nullable: false,
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
        }
    )
    @JoinColumn({name: 'order_private_coach_session_id'})
    orderPrivateCoachSession!: OrderPrivateCoachSession;
}
