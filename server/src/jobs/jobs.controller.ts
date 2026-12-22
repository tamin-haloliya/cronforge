import { Body, Controller, Post } from '@nestjs/common';
import { RegisterJobDto } from './dto/register-job.dto.js';
import { JobsService } from './jobs.service.js';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsSerice: JobsService) {}

  @Post('register')
  async registerJob(@Body() registerJobDto: RegisterJobDto) {
    return await this.jobsSerice.registerJob(registerJobDto);
  }
}
