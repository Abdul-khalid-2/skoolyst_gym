import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Membership } from './Membership';
import { RecurringMembershipAlertType } from "../../schema/recurring-membership-alert/enum";

@Entity({ name: 'recurring_membership_alerts' })
export class RecurringMembershipAlert {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column('uuid',{ nullable: true, name: 'membership_id' })
    membershipId: string;

    @Column({ type: 'enum', enum: RecurringMembershipAlertType, name: 'type' })
    type: RecurringMembershipAlertType;

    @Column({ type: 'date', name: 'notified_at' })
    notifiedAt: Date;

    @ManyToOne(() => Membership)
    @JoinColumn({ name: 'membership_id' })
    membership: Membership;
}
