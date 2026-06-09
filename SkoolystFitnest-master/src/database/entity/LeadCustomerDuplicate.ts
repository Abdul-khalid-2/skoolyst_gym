import {Entity, Column, PrimaryGeneratedColumn, BaseEntity, OneToOne, JoinColumn, ManyToOne} from 'typeorm';
import {Lead} from "./Lead";
import {Customer} from "./Customer";

@Entity('lead_customer_duplicates')
export class LeadCustomerDuplicate extends BaseEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'lead_id', type: 'uuid' })
    leadId: string;

    @Column({ name: 'customer_id', type: 'uuid' })
    customerId: string;

    @Column({ name: 'gym_id', type: 'uuid' })
    gymId: string;

    @Column({ name: 'duplicate_lead_id', type: 'uuid' })
    duplicateLeadId: string;

    @Column({ name: 'duplicate_customer_id', type: 'uuid', nullable: true })
    duplicateCustomerId: string;

    /**
    * Relations
    * */
    @OneToOne(() => Lead)
    @JoinColumn({name: 'lead_id'})
    lead: Lead;

    @ManyToOne(() => Customer, { nullable: true })
    @JoinColumn({ name: 'duplicate_customer_id' })
    duplicateCustomer: Customer;
}