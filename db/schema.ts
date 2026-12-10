import {sqliteTable,text,integer,uniqueIndex,index} from 'drizzle-orm/sqlite-core';
export const classes=sqliteTable('classes',{
 id:text('id').primaryKey(),teacherId:text('teacher_id').notNull(),year:integer('year').notNull(),grade:integer('grade').notNull(),room:integer('room').notNull(),label:text('label').notNull(),createdAt:integer('created_at').notNull()
});
export const students=sqliteTable('students',{
 id:text('id').primaryKey(),classId:text('class_id').notNull().references(()=>classes.id),number:integer('number').notNull(),name:text('name').notNull(),codeHash:text('code_hash').notNull(),codeCipher:text('code_cipher'),codeVersion:integer('code_version').notNull().default(1),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('student_class_number').on(t.classId,t.number),uniqueIndex('student_code_hash').on(t.codeHash)]);
export const sessions=sqliteTable('student_sessions',{
 tokenHash:text('token_hash').primaryKey(),studentId:text('student_id').notNull().references(()=>students.id),codeVersion:integer('code_version').notNull(),expiresAt:integer('expires_at').notNull()
});
export const submissions=sqliteTable('submissions',{
 id:text('id').primaryKey(),studentId:text('student_id').notNull().references(()=>students.id),status:text('status').notNull(),albumJson:text('album_json').notNull(),createdAt:integer('created_at').notNull(),submittedAt:integer('submitted_at')
},t=>[index('submission_student_status').on(t.studentId,t.status)]);
export const files=sqliteTable('submission_files',{
 submissionId:text('submission_id').notNull().references(()=>submissions.id),kind:text('kind').notNull(),objectKey:text('object_key').notNull(),size:integer('size').notNull(),contentType:text('content_type').notNull()
},t=>[uniqueIndex('submission_file_kind').on(t.submissionId,t.kind)]);
export const limits=sqliteTable('request_limits',{
 key:text('key').primaryKey(),count:integer('count').notNull(),expiresAt:integer('expires_at').notNull()
});
