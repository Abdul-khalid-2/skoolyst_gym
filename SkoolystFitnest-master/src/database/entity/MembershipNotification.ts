import {Entity, Column, PrimaryGeneratedColumn, BaseEntity, Index, CreateDateColumn, OneToOne, JoinColumn} from 'typeorm';
import {MembershipNotificationType, NotificationDeliveryStatus} from "../../schema/membership/enum";
import {Membership} from "./Membership";

@Entity({ name: 'membership_notifications' })
export class MembershipNotification extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('uuid', { name: 'membership_id' })
    @Index()
    membershipId: string;

    @Column('uuid', { name: 'gym_id' })
    gymId!: string;

    @Column({ name: 'type', type: 'enum', enum:MembershipNotificationType })
    type: MembershipNotificationType;

    @Column({ name: 'delivery_status', type: 'enum', enum: NotificationDeliveryStatus, default: NotificationDeliveryStatus.PENDING })
    deliveryStatus: NotificationDeliveryStatus;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    @OneToOne(() => Membership, (membership) => membership.notification)
    @JoinColumn({ name: 'membership_id', referencedColumnName: 'id' })
    membership: Membership;
}
