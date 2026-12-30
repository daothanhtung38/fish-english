package vn.luma.operations;

import vn.luma.services.IdentityService;
import vn.luma.repositories.IdentityRepository;
import vn.luma.models.dtos.IdentityModels;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import vn.luma.models.configuration.DemoProperties;
import vn.luma.models.security.AccountRole;

@Component @Profile("local")
@EnableConfigurationProperties(DemoProperties.class)
public class DemoSeed implements CommandLineRunner {
    private final IdentityService service;
    private final IdentityRepository identities;
    private final String password;
    public DemoSeed(IdentityService s,IdentityRepository i,DemoProperties properties){service=s;identities=i;password=properties.demoPassword();}
    public void run(String... args) {
        for(AccountRole accountRole:AccountRole.values()) {
            String role=accountRole.name();
            String email=(role.equals("LEARNER")?"demo":role.toLowerCase())+"@luma.local";
            if(identities.findByProviderAndSubject("email",email).isEmpty())
                service.create(new IdentityModels.Registration(role.equals("LEARNER")?"Tùng Đào":"Luma "+role,email,password),role,true);
        }
    }
}
