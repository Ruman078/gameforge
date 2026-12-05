import { ApiError, missing } from '../domain/errors.js';
import { transaction } from './database.js';
import { owned } from './projects.js';

const fields='id,name,mime_type AS mime,byte_size AS size,width,height,content_hash AS hash,created_at AS "createdAt"';
export class Assets {
  constructor(pool) {this.pool=pool;}
  async list(owner,project) {
    return transaction(this.pool,async client=>{
      await owned(client,owner,project);
      return (await client.query('SELECT '+fields+' FROM assets WHERE project_id=$1 ORDER BY created_at,name',[project])).rows;
    },true);
  }
  async upload(owner,project,file) {
    return transaction(this.pool,async client=>{
      await owned(client,owner,project,true);
      const {rows:[usage]}=await client.query('SELECT COALESCE(sum(byte_size),0) AS bytes,count(*) AS count FROM assets WHERE project_id=$1',[project]);
      if(Number(usage.count)>=2000 || Number(usage.bytes)+file.size>256*1024*1024) throw new ApiError(413,'ASSET_QUOTA','Project asset storage is limited to 256 MiB and 2000 files.');
      return (await client.query('INSERT INTO assets(project_id,name,mime_type,byte_size,file_data,content_hash,width,height) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING '+fields,[project,file.name,file.mime,file.size,file.bytes,file.hash,file.width,file.height])).rows[0];
    });
  }
  async file(owner,project,id) {
    const row=(await this.pool.query('SELECT a.file_data,a.mime_type,a.name FROM assets a JOIN projects p ON p.id=a.project_id WHERE a.id=$1 AND a.project_id=$2 AND p.user_id=$3',[id,project,owner])).rows[0];
    if(!row) throw missing();
    return row;
  }
  async remove(owner,project,id) {
    return transaction(this.pool,async client=>{
      await owned(client,owner,project,true);
      const dependent=await client.query(`SELECT EXISTS (
        SELECT FROM projects WHERE id=$1 AND jsonb_path_exists(metadata,'$.** ? (@ == $id)',jsonb_build_object('id',$2::text))
        UNION ALL SELECT FROM game_objects WHERE project_id=$1 AND jsonb_path_exists(components,'$.** ? (@ == $id)',jsonb_build_object('id',$2::text))
        UNION ALL SELECT FROM scenes WHERE project_id=$1 AND jsonb_path_exists(settings,'$.** ? (@ == $id)',jsonb_build_object('id',$2::text))
        UNION ALL SELECT FROM events WHERE project_id=$1 AND jsonb_path_exists(definition,'$.** ? (@ == $id)',jsonb_build_object('id',$2::text))
        UNION ALL SELECT FROM project_versions WHERE project_id=$1 AND jsonb_path_exists(document,'$.** ? (@ == $id)',jsonb_build_object('id',$2::text))
      ) AS used`,[project,id]);
      if(dependent.rows[0].used) throw new ApiError(409,'ASSET_IN_USE','Remove references from the project and saved versions before deleting this asset.');
      if(!(await client.query('DELETE FROM assets WHERE project_id=$1 AND id=$2',[project,id])).rowCount) throw missing();
    });
  }
}
