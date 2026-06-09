import { Entity, BaseEntity, PrimaryColumn, Index } from 'typeorm';

@Entity({ name: 'admin_roles' })
export class AdminRole extends BaseEntity {

    @PrimaryColumn({ name: 'admin_id' ,type: "uuid" })
    @Index()
    adminId!: string;

    @PrimaryColumn({ name: 'role_id' ,type: "uuid" })
    @Index()
    roleId!: string;

}