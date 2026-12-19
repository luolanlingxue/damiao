using System;
class AlarmRulesTest {
 static void Check(bool ok,string text){if(!ok)throw new Exception(text);}
 static void Main(){var friday=new DateTime(2026,12,4,10,0,0,DateTimeKind.Local).ToUniversalTime();var tomorrow=Damiao.NextAlarmTime(9,0,"once",friday).ToLocalTime();Check(tomorrow.Day==5&&tomorrow.Hour==9,"past time rolls to tomorrow");var monday=Damiao.NextAlarmTime(9,0,"weekdays",friday).ToLocalTime();Check(monday.Day==7&&monday.DayOfWeek==DayOfWeek.Monday,"weekend skipped");Check(Damiao.NextAlarmTime(11,0,"weekdays",friday).ToLocalTime().Day==4,"same-day future preserved");Check(Damiao.NextAlarmTime(10,0,"daily",friday).ToLocalTime().Day==5,"equal timestamp schedules next day");Console.WriteLine("PASS: native alarm scheduling, midnight rollover and weekdays");}
}
