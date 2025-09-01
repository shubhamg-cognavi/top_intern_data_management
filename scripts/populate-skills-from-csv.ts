import { parse } from 'csv-parse';
import { createReadStream } from 'fs';
import { join } from 'path';
import { skillsMaster } from '../shared/schema';
import { db } from '../server/db';

interface CSVSkillRow {
  _id: string;
  id: string; // masterId
  name: string;
  verified: string;
  description: string;
  category: string;
  skillType: string;
  marketDemand: string;
  aliases: string;
  'hierarchy.parent': string;
  'hierarchy.children': string;
  ecosystem: string;
  careerPaths: string;
  milestones: string;
  assessments: string;
  isHidden: string;
  lastUpdated: string;
}

function parseJSONField(field: string): any {
  if (!field || field.trim() === '') return [];
  try {
    return JSON.parse(field);
  } catch (e) {
    console.warn(`Failed to parse JSON field: ${field}`);
    return [];
  }
}

function parseBooleanField(field: string): boolean {
  return field?.toLowerCase() === 'true' || field === 'TRUE';
}

async function populateSkillsFromCSV() {
  console.log('🚀 Starting skills population from CSV...');
  
  try {
    // Clear existing skills
    console.log('🗑️  Clearing existing skills...');
    await db.delete(skillsMaster);
    console.log('✅ Existing skills cleared');

    const csvPath = join(process.cwd(), 'attached_assets', 'Skill Dictionary  - Master skill taxonomy_1756733071529.csv');
    console.log(`📂 Reading CSV from: ${csvPath}`);
    
    const records: CSVSkillRow[] = [];
    
    // Parse CSV file
    await new Promise((resolve, reject) => {
      createReadStream(csvPath)
        .pipe(parse({
          columns: true,
          skip_empty_lines: true,
        }))
        .on('data', (row: CSVSkillRow) => {
          records.push(row);
        })
        .on('end', resolve)
        .on('error', reject);
    });

    console.log(`📊 Found ${records.length} skills in CSV`);

    // Insert skills in batches
    const batchSize = 50;
    let insertedCount = 0;
    
    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize);
      
      const skillsData = batch.map(row => {
        // Parse hierarchical relationships
        const parentSkill = row['hierarchy.parent']?.trim() || null;
        const childSkills = parseJSONField(row['hierarchy.children']);
        
        // Parse milestones with proper structure
        let milestones: Array<{level: string; text: string}> = [];
        try {
          const parsedMilestones = parseJSONField(row.milestones);
          if (Array.isArray(parsedMilestones)) {
            milestones = parsedMilestones.map((m: any) => ({
              level: m.level || 'Unknown',
              text: m.text || ''
            }));
          }
        } catch (e) {
          console.warn(`Failed to parse milestones for ${row.name}:`, e);
        }

        return {
          masterId: row.id,
          name: row.name,
          verified: parseBooleanField(row.verified),
          description: row.description || null,
          category: row.category,
          skillType: row.skillType || null,
          marketDemand: row.marketDemand || null,
          aliases: parseJSONField(row.aliases),
          parentSkill,
          childSkills,
          ecosystem: parseJSONField(row.ecosystem),
          careerPaths: parseJSONField(row.careerPaths),
          // milestones,
          // assessments: parseJSONField(row.assessments),
          // isHidden: parseBooleanField(row.isHidden),
          isActive: true,
          // lastUpdated: row.lastUpdated ? new Date(row.lastUpdated) : new Date(),
        };
      });

      try {
        await db.insert(skillsMaster).values(skillsData);
        insertedCount += skillsData.length;
        console.log(`✅ Inserted batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(records.length/batchSize)} (${insertedCount}/${records.length} skills)`);
      } catch (error) {
        console.error(`❌ Failed to insert batch starting at index ${i}:`, error);
        // Log the problematic data for debugging
        console.error('Problematic data:', skillsData.slice(0, 2));
      }
    }

    console.log(`🎉 Successfully populated ${insertedCount} skills from CSV!`);
    
    // Show summary stats
    const techSkills = records.filter(r => r.category === 'Technology').length;
    const softSkills = records.filter(r => r.category === 'Soft Skill').length;
    const hardSkills = records.filter(r => r.category === 'Hard Skill').length;
    
    console.log('📈 Summary:');
    console.log(`   - Technology skills: ${techSkills}`);
    console.log(`   - Soft skills: ${softSkills}`);
    console.log(`   - Hard skills: ${hardSkills}`);
    console.log(`   - Total: ${records.length}`);

  } catch (error) {
    console.error('❌ Error populating skills:', error);
    process.exit(1);
  }
}

// Run the script
populateSkillsFromCSV()
  .then(() => {
    console.log('✨ Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Script failed:', error);
    process.exit(1);
  });