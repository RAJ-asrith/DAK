package com.example.dak.service;

import java.util.Optional;
import java.util.Date;
import java.util.List;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.ParseException;
import java.text.SimpleDateFormat;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.example.dak.entity.DakDirector;
import com.example.dak.repository.DakDirectorRepository;


@Service
public class DakDirectorService {

    @Autowired
    private DakDirectorRepository dakDirectorRepository;
    
    @Value("${file.upload.path:./uploads}")
    private String uploadPath;
    
    public static String convertDate(String inputDate) {
        String [] dateParts=inputDate.split("-");
        
        //System.out.println(dateParts[0]);
        //System.out.println(dateParts[1]);
        
        for(String a:dateParts) {
        	//System.err.println(a+"          date parts sasdasdasd");
        }
        
        int year=Integer.parseInt(dateParts[0]);
        int month=Integer.parseInt(dateParts[1]);
        
        String transform=dateParts[2].substring(0,2);
        int day=Integer.parseInt(transform);
        //System.out.println(transform);
       
        int newYear=day+2000;
        int newDate=year-2000;
        
       
        String formatYear=String.format("%02d", newYear);
        String formatMonth=String.format("%02d", month);
        String formatDate=String.format("%02d", newDate);
        //System.err.println(year+"         ???????????????????????");
        
        
        
        //System.err.println(formatMonth+"      >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>"+formatDate);
        
        String dd=formatYear+"-"+formatMonth+"-"+formatDate;
        
        //System.err.println(dd+"???????????????????????");
       return dd;
    }

    public List<DakDirector> getDirector() {
    	
    	List<DakDirector> d=dakDirectorRepository.findAll();
    	
    	for(DakDirector a:d) {
    		//System.err.println(a.getRecDate());
    		
    		String e=a.getRecDate().toString();
    		
    		//System.err.println(e+"             ++++++++++++++++++++++++++++++++++++++");
    		String op=convertDate(e);
    		//System.err.println(op+"                     ========================================");
    		SimpleDateFormat sdf=new SimpleDateFormat("yyyy-MM-dd");
    		
    		try {
				Date finalRecDate=sdf.parse(op);
				
				a.setRecDate(finalRecDate);
				
				
				System.err.println(finalRecDate+"             ****************************");
			} catch (ParseException e1) {
				// TODO Auto-generated catch block
				e1.printStackTrace();
			}
    		
    		
    	}
    	
        return d;
    }

	public List<DakDirector> getAllmessList(String rec_date) {
		// TODO Auto-generated method stub
		return dakDirectorRepository.findByrec_date(rec_date);
	}
//	 public List<Urgentmessage1> getAllmessList(String initiaterpers) {
//			
//	        return messageRepo.findByInitiaterpers(initiaterpers);
//
//
//	
//}

	 public String generateUniqueFileName(String originalFileName, String directoryPath) {
        Path uploadDir = Paths.get(uploadPath, directoryPath);
        
        // Extract filename and extension
        String nameWithoutExtension = originalFileName.substring(0, originalFileName.lastIndexOf("."));
        String extension = originalFileName.substring(originalFileName.lastIndexOf("."));
        
        String finalFileName = originalFileName;
        int counter = 1;
        
        // Check if file exists, if yes add (1), (2), etc.
        while (Files.exists(uploadDir.resolve(finalFileName))) {
            finalFileName = nameWithoutExtension + "(" + counter + ")" + extension;
            counter++;
        }
        
        return finalFileName;
    }



//	@SuppressWarnings("unchecked")
//	public List<DakDirector> getDateDirector(LocalDate date) {
//		// TODO Auto-generated method stub
//		return dakDirectorRepository.findByLetterDate(date);
//	}

}
