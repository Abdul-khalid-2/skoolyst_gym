import {Entity, Column, BaseEntity, Index, PrimaryColumn} from 'typeorm';
import {PaymentProvider} from "../../schema/root/enum";

@Entity({name: 'checkout_customers'})
@Index(['customerId', 'customerToken', 'paymentProvider'], {unique: true})
export class CheckoutCustomer extends BaseEntity {
    @Column('uuid', {name: 'customer_id'})
    @PrimaryColumn()
    customerId!: string;

    @Column({name: 'customer_token'})
    @PrimaryColumn()
    customerToken!: string;

    @Column({name: 'payment_provider', type: 'enum', enum: PaymentProvider, nullable: true})
    paymentProvider!: PaymentProvider;
}