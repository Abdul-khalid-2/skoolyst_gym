import { Entity, BaseEntity, Index, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import {Brand} from "./Brand";
import {Admin} from "./Admin";

@Entity({ name: 'brand_admins' })
export class BrandAdmin extends BaseEntity {

    @PrimaryColumn({ name: 'brand_id' ,type: "uuid" })
    @Index()
    brandId!: string;

    @PrimaryColumn({ name: 'admin_id' ,type: "uuid" })
    @Index()
    adminId!: string;

    @ManyToOne(() => Brand)
    @JoinColumn({ name: 'brand_id' })
    brand!: Brand;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'admin_id' })
    admin!: Admin;
}
