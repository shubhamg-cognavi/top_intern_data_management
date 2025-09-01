import { readFileSync } from 'fs';
import { parse } from 'csv-parse/sync';
import { db } from '../server/db';
import { skillsMaster } from '../shared/schema';

interface SkillCSVRow {
  _id: string;
  id: string;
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

function parseJSONSafely(str: string): any {
  if (!str || str.trim() === '') return [];
  try {
    return JSON.parse(str);
  } catch (error) {
    console.warn(`Failed to parse JSON: ${str}`);
    return [];
  }
}

async function populateSkillsFromCSV() {
  try {
    console.log('Reading CSV file...');
    const csvContent = readFileSync('attached_assets/Skill Dictionary  - Master skill taxonomy_1756732206586.csv', 'utf-8');
    
    const records: SkillCSVRow[] = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
    });

    console.log(`Processing ${records.length} skills...`);

    for (const record of records) {
      const aliases = parseJSONSafely(record.aliases);
      const childSkills = parseJSONSafely(record['hierarchy.children']);
      const ecosystem = parseJSONSafely(record.ecosystem);
      const careerPaths = parseJSONSafely(record.careerPaths);
      
      const skillData = {
        masterId: record.id,
        name: record.name,
        verified: record.verified === 'TRUE',
        description: record.description || null,
        category: record.category,
        skillType: record.skillType || null,
        marketDemand: record.marketDemand || null,
        aliases,
        parentSkill: record['hierarchy.parent'] || null,
        childSkills,
        ecosystem,
        careerPaths,
        relevantCourses: [], // Can be populated later if needed
        relevantRoles: [], // Can be populated later if needed
        isActive: record.isHidden !== 'TRUE',
      };

      try {
        await db.insert(skillsMaster).values(skillData).onConflictDoNothing();
        console.log(`✓ Inserted skill: ${record.name}`);
      } catch (error) {
        console.error(`✗ Failed to insert ${record.name}:`, error);
      }
    }

    console.log('Skills population completed!');
    
    // Print summary statistics
    const totalSkills = await db.select().from(skillsMaster);
    const hardSkills = totalSkills.filter(s => s.category === 'Technology' || s.category === 'Hard Skill');
    const softSkills = totalSkills.filter(s => s.category === 'Soft Skill');
    
    console.log('\nSummary:');
    console.log(`Total skills: ${totalSkills.length}`);
    console.log(`Hard/Technical skills: ${hardSkills.length}`);
    console.log(`Soft skills: ${softSkills.length}`);
    
  } catch (error) {
    console.error('Error populating skills:', error);
  }
}

// Run if this file is executed directly
if (process.argv[1] === new URL(import.meta.url).pathname) {
  populateSkillsFromCSV().then(() => process.exit(0)).catch((error) => {
    console.error('Failed to populate skills:', error);
    process.exit(1);
  });
}

export { populateSkillsFromCSV };